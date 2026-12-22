import { createHash } from 'node:crypto';
import { readFile, readdir, realpath } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';

type BundleFile = [path: string, contents: string, executable?: boolean];
type PackageManifest = { name: string; dependencies?: Record<string, string> };
const serverDirectory = fileURLToPath(new URL('..', import.meta.url));
const ignoredDirectories = new Set(['node_modules', '.github', 'test', 'tests', 'benchmark', 'benchmarks', 'docs', 'examples']);
let bundle: Promise<{ digest: string; contents: string }> | undefined;

export function loadSshWorkbenchBundle() {
  bundle ??= createBundle().catch(error => { bundle = undefined; throw error; });
  return bundle;
}

/** Send only the production runtime that is already shipped with this copy of AstraGit. */
async function createBundle() {
  const files: BundleFile[] = [];
  const packageFiles = new Map<string, Promise<BundleFile[]>>();
  async function addPackage(directory: string, destination: string, inherited: ReadonlyMap<string, string>) {
    const manifestPath = join(directory, 'package.json');
    const manifest: PackageManifest = JSON.parse(await readFile(manifestPath, 'utf8'));
    const require = createRequire(manifestPath);
    if (!packageFiles.has(directory)) packageFiles.set(directory, readPackageFiles(directory, manifest.name.startsWith('@astragit/')));
    for (const [file, bytes] of await packageFiles.get(directory)!) files.push([`${destination}/${file}`, bytes]);

    // Resolve from the importing package, as Node does, so nested versions also work
    // with both the development pnpm layout and the installed application.
    const visible = new Map(inherited);
    visible.set(manifest.name, directory);
    const dependencies = await Promise.all(Object.keys(manifest.dependencies ?? {}).sort().map(async name =>
      [name, await resolvePackage(require.resolve(name), name)] as const,
    ));
    const nested = dependencies.filter(([name, directory]) => visible.get(name) !== directory);
    for (const [name, directory] of nested) visible.set(name, directory);
    for (const [name, directory] of nested) await addPackage(directory, `${destination}/node_modules/${name}`, visible);
  }

  await addPackage(await realpath(serverDirectory), 'node_modules/@astragit/git-server', new Map());
  const runtime = process as NodeJS.Process & { astraGitResources?: string; resourcesPath?: string };
  const resourcesPath = runtime.astraGitResources ?? runtime.resourcesPath;
  const bundledFlow = resourcesPath ? join(resourcesPath, 'git-flow-avh') : undefined;
  const flow = bundledFlow && await readdir(bundledFlow).catch(() => null)
    ? bundledFlow : fileURLToPath(new URL('../../../vendor/git-flow-avh/', import.meta.url));
  for (const name of (await readdir(flow)).sort()) {
    files.push([`git-flow-avh/${name}`, (await readFile(join(flow, name))).toString('base64'), name === 'git-flow']);
  }
  const compressed = await promisify(gzip)(JSON.stringify(files));
  return { digest: createHash('sha256').update(compressed).digest('hex'), contents: compressed.toString('base64') };
}

async function resolvePackage(entry: string, name: string): Promise<string> {
  let directory = dirname(entry);
  for (;;) {
    const manifest = await readFile(join(directory, 'package.json'), 'utf8').catch(() => '');
    if (manifest && JSON.parse(manifest).name === name) return realpath(directory);
    const parent = dirname(directory);
    if (parent === directory) throw new Error(`AstraGit runtime dependency is missing: ${name}`);
    directory = parent;
  }
}

async function readPackageFiles(root: string, workspace: boolean): Promise<BundleFile[]> {
  const result: BundleFile[] = [];
  async function visit(relative = '') {
    const entries = await readdir(join(root, relative), { withFileTypes: true });
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
      const file = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.isDirectory() && !ignoredDirectories.has(entry.name) && !entry.name.startsWith('.') && (!workspace || file === 'dist' || relative)) {
        await visit(file);
      } else if (entry.isFile() && (/\.(?:js|mjs|cjs|json)$/u.test(file) || /^(?:licen[cs]e|notice|copying)/iu.test(basename(file))) && (!workspace || file === 'package.json' || file.startsWith('dist/'))) {
        result.push([file, (await readFile(join(root, file))).toString('base64')]);
      }
    }
  }
  await visit();
  return result;
}
