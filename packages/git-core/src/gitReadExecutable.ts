import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';

const reads = new Set(['rev-parse', 'rev-list', 'for-each-ref', 'ls-files', 'ls-tree', 'cat-file', 'status', 'diff', 'diff-tree', 'show', 'log', 'blame', 'merge-base']);

function isRead(args: readonly string[]): boolean {
  let index = 0;
  while (args[index] === '-c') index += 2;
  const command = args[index], subcommand = args[index + 1];
  return !!command && (reads.has(command) || (command === 'worktree' && subcommand === 'list') ||
    (command === 'remote' && subcommand === '-v') || (command === 'stash' && (subcommand === 'list' || subcommand === 'show')) ||
    (command === 'reflog' && subcommand === '-n'));
}

interface ToolchainProbe { expires: number; executable?: string }
let selected: ToolchainProbe | undefined;

/** Resolve the system toolchain while the server initializes its database.
 * Avoid invoking the developer tools selector on machines without an installation. */
export function prepareGitReads() {
  if (process.platform === 'darwin' && (existsSync('/Applications/Xcode.app/Contents/Developer/usr/bin/git') ||
      existsSync('/Library/Developer/CommandLineTools/usr/bin/git'))) systemGit(process.env);
}

export function gitReadExecutable(args: readonly string[], env: NodeJS.ProcessEnv = process.env): string {
  return process.platform === 'darwin' && isRead(args) ? systemGit(env) : 'git';
}

/** Apple's /usr/bin/git starts a toolchain selector on every invocation. Ask it
 * in the background. Until it succeeds, preserve normal PATH resolution. */
function systemGit(env: NodeJS.ProcessEnv): string {
  if (!env.PATH || env.DEVELOPER_DIR || env.TOOLCHAINS || env.SDKROOT || env.GIT_EXEC_PATH) return 'git';
  const directories = env.PATH.split(':');
  const system = directories.indexOf('/usr/bin');
  if (system < 0) return 'git';
  // Recheck precedence even while cached. Relative entries depend on the checkout.
  for (let index = 0; index < system; index++) {
    const directory = directories[index]!;
    if (!directory.startsWith('/') || existsSync(`${directory}/git`)) return 'git';
  }
  if (!selected || selected.expires <= Date.now()) {
    const probe: ToolchainProbe = { expires: Date.now() + 60_000 };
    selected = probe;
    execFile('/usr/bin/xcrun', ['--find', 'git'], { cwd: '/', env: { PATH: '/usr/bin:/bin' }, timeout: 3000 }, (error, stdout) => {
      const path = stdout.trim();
      if (!error && /^\/(?:Applications\/[^/\r\n]+\.app\/Contents\/Developer|Library\/Developer\/CommandLineTools)\/usr\/bin\/git$/u.test(path)) {
        probe.executable = path;
      }
    });
  }
  const binary = selected.executable;
  return binary && existsSync(binary) ? binary : 'git';
}
