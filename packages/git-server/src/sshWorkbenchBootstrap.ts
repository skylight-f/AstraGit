import { createHash } from 'node:crypto';
import { lstat, mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import type { LocalGitAppProject } from './projectStore.js';

const worker = 'node_modules/@astragit/git-server/dist/sshWorkbenchProcess.js';
const maximumBundleBytes = 64 * 1024 * 1024;
const digestOf = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');

/** This compiled module runs from a data URL, before the remote runtime exists. */
export async function boot(lines: AsyncIterator<string>) {
  process.stdout.on('error', () => { /* Losing the SSH pipe is handled by the request loop. */ });
  const send = (frame: object) => {
    const payload = JSON.stringify(frame).replace(/[\u007f-\uffff]/g, character => `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`);
    process.stdout.write('AstraGit workbench 1 ' + payload + '\n');
  };
  const next = async () => {
    const item = await lines.next();
    if (item.done || item.value.length > maximumBundleBytes || !item.value.startsWith('AstraGit workbench 1 ')) throw new Error('Invalid SSH workbench startup frame.');
    return JSON.parse(item.value.slice('AstraGit workbench 1 '.length));
  };
  try {
    const sqlite = await import('node:sqlite').catch(() => undefined);
    const [major, minor] = process.versions.node.split('.').map(Number);
    if (typeof sqlite?.DatabaseSync !== 'function' || major < 22 || (major === 22 && minor < 14)) {
      const error = new Error('开发机的 SSH 会话需要在 PATH 中提供 Node.js 22.14 或更新版本。');
      throw Object.assign(error, { code: 'ASTRAGIT_SSH_WORKSPACE_NODE_REQUIRED' });
    }
    send({ type: 'hello' });
    const { digest, project } = await next() as { digest: string; project: LocalGitAppProject };
    if (!/^[a-f0-9]{64}$/u.test(digest) || typeof project?.id !== 'string' || typeof project.localPath !== 'string') {
      throw new Error('Invalid SSH workbench identity.');
    }
    const home = join(homedir(), '.astragit-workspace');
    await ensureDirectory(home);
    const runtimes = join(home, 'runtimes');
    await ensureDirectory(runtimes);
    const runtime = join(runtimes, digest);
    if (!(await lstat(join(runtime, worker)).catch(() => null))?.isFile()) {
      send({ type: 'bundle' });
      const payload = await next() as { contents: string };
      const compressed = Buffer.from(payload.contents, 'base64');
      if (digestOf(compressed) !== digest) throw new Error('SSH workbench runtime checksum mismatch.');
      const files = JSON.parse(gunzipSync(compressed, { maxOutputLength: maximumBundleBytes }).toString('utf8')) as Array<[string, string, boolean?]>;
      const staging = await mkdtemp(join(runtimes, '.install-'));
      try {
        for (const [file, data, executable] of files) {
          if (!file || /[\\:]/u.test(file) || file.includes('\0') || file.split('/').some(part => !part || part === '.' || part === '..')) {
            throw new Error('Invalid SSH workbench runtime path.');
          }
          const destination = resolve(staging, file);
          if (!destination.startsWith(staging + sep)) throw new Error('SSH workbench runtime path is outside its installation directory.');
          await mkdir(dirname(destination), { recursive: true, mode: 0o700 });
          await writeFile(destination, Buffer.from(data, 'base64'), { flag: 'wx', mode: executable ? 0o700 : 0o600 });
        }
        await rename(staging, runtime).catch(async error => {
          // A simultaneous connection may have installed the same immutable runtime.
          if (!(await lstat(join(runtime, worker)).catch(() => null))?.isFile()) throw error;
        });
      } finally { await rm(staging, { recursive: true, force: true }); }
    }
    const workspaces = join(home, 'workspaces');
    await ensureDirectory(workspaces);
    const storage = join(workspaces, digestOf(JSON.stringify([project.id, project.localPath])));
    await ensureDirectory(storage);
    // Git Flow resolves the same verified resources as the desktop application.
    Object.assign(process, { resourcesPath: runtime });
    const entry: typeof import('./sshWorkbenchProcess.js') = await import(pathToFileURL(join(runtime, worker)).href);
    await entry.serveSshWorkbench(project, storage, lines);
  } catch (error) {
    const failure = error as { code?: string; message?: string };
    send({ type: 'failure', error: {
      code: failure.code?.startsWith('ASTRAGIT_') ? failure.code : 'ASTRAGIT_SSH_WORKSPACE_START_FAILED',
      message: failure.message ?? '无法启动开发机上的 AstraGit 工作台。',
    } });
    process.exitCode = 1;
  }
}

async function ensureDirectory(path: string) {
  await mkdir(path, { mode: 0o700 }).catch(error => { if (error.code !== 'EEXIST') throw error; });
  const info = await lstat(path);
  if (!info.isDirectory() || info.isSymbolicLink()) throw new Error('AstraGit SSH storage must be a regular directory.');
}
