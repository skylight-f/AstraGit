import { execFile } from 'node:child_process';
import { type SshWorkspaceLocation, isSshWindowsWorkspacePath, isSshWorkspaceHost, isSshWorkspacePath } from '@astragit/shared';
import { redactGitOutput } from './index.js';
import { readWindowsSshReply, windowsSshShell } from './sshGitWindows.js';

function shellArg(value: string): string {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

function sshGitError(code: string, message: string, details?: string, statusCode = 400) {
  return Object.assign(new Error(message), { code, statusCode, ...(details ? { details } : {}) });
}

const workspaceErrors: Record<number, [string, string]> = {
  81: ['ASTRAGIT_SSH_WORKSPACE_DIRECTORY_MISSING', '无法进入远程目录，请检查路径及权限。'],
  82: ['ASTRAGIT_SSH_WORKSPACE_GIT_MISSING', '找不到开发机上的 Git，请检查 SSH 会话的 PATH。'],
  83: ['ASTRAGIT_SSH_WORKSPACE_ROOT_REQUIRED', '请选择远程 Git 工作区的根目录。'],
  88: ['ASTRAGIT_SSH_WORKSPACE_WINDOWS_GIT_REQUIRED', '找不到 Windows 开发机上的 Git Bash。'],
};
const outputStart = Buffer.from('AstraGit SSH workspace\0');

/** Check the selected root before registering the project and starting its workbench. */
export async function resolveSshWorkspaceLocation(location: SshWorkspaceLocation, controlPath?: string, signal?: AbortSignal): Promise<SshWorkspaceLocation> {
  if (!isSshWorkspaceHost(location.host)) throw sshGitError('ASTRAGIT_SSH_WORKSPACE_HOST_INVALID', '请输入有效的 SSH 主机或主机别名。');
  if (!isSshWorkspacePath(location.path)) throw sshGitError('ASTRAGIT_SSH_WORKSPACE_PATH_INVALID', '请输入开发机上的绝对目录路径。');
  const windows = isSshWindowsWorkspacePath(location.path);
  const directory = windows ? location.path.replaceAll('\\', '/') : location.path;
  const script = [
    'unset CDPATH GIT_DIR GIT_COMMON_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_OBJECT_DIRECTORY GIT_ALTERNATE_OBJECT_DIRECTORIES GIT_NAMESPACE GIT_DIFF_OPTS GIT_EXTERNAL_DIFF',
    `export LC_ALL=${windows ? 'C.UTF-8' : 'C'} GIT_TERMINAL_PROMPT=0`,
    'export GIT_OPTIONAL_LOCKS=0',
    `cd -P ${shellArg(directory)} || exit 81`,
    'workspaceRoot=$PWD',
    windows ? 'workspacePath=$(cygpath -aw -- "$workspaceRoot") || exit 88' : 'workspacePath=$workspaceRoot',
    'command -v git >/dev/null 2>&1 || exit 82',
    '[ "$(git rev-parse --is-inside-work-tree)" = true ] && prefix=$(git rev-parse --show-prefix) && [ -z "$prefix" ] || exit 83',
    "printf 'AstraGit SSH workspace\\000'",
    'printf "%s\\000" "$workspacePath"',
    '',
  ].join('\n');
  signal?.throwIfAborted();
  const result = await new Promise<{ output: Buffer; stderr: string; error: Error | null }>(resolve => {
    const child = execFile('ssh', [
      '-T', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=8', '-o', 'ServerAliveInterval=10',
      '-o', 'ServerAliveCountMax=2', '-o', 'RemoteCommand=none', '-o', 'ClearAllForwardings=yes',
      '-o', 'ForwardAgent=no', '-o', 'PermitLocalCommand=no',
      ...(controlPath ? ['-S', controlPath, '-o', 'ControlMaster=no'] : []),
      '--', location.host, ...(windows ? windowsSshShell : ['sh', '-s']),
    ], {
      encoding: 'buffer', maxBuffer: 1024 * 1024, timeout: 24_000, signal, windowsHide: true,
    }, (error, output, stderr) => resolve({ error, output, stderr: stderr.toString('utf8') }));
    child.stdin?.on('error', () => { /* Connection failures arrive through execFile. */ });
    child.stdin?.end(windows ? `${Buffer.from(script).toString('base64')}\n` : script, 'utf8');
  });
  signal?.throwIfAborted();
  const windowsReply = windows ? readWindowsSshReply(result.output) : undefined;
  const received = windowsReply?.output ?? result.output;
  const start = received.indexOf(outputStart);
  const output = start < 0 ? received : received.subarray(start + outputStart.length);
  const error = result.error as (Error & { code?: string | number; killed?: boolean }) | null;
  const exitCode = typeof error?.code === 'string' || error?.code === 255 ? error.code : windowsReply?.exitCode ?? error?.code;
  const failed = error || (exitCode !== undefined && exitCode !== 0);
  if (exitCode === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') {
    throw sshGitError('ASTRAGIT_SSH_WORKSPACE_OUTPUT_LIMIT', '远程 Git 输出超过读取限制。');
  }
  if (failed) {
    const details = redactGitOutput(result.stderr || output.toString('utf8')).trim().slice(0, 8_000);
    const workspaceError = typeof exitCode === 'number' ? workspaceErrors[exitCode] : undefined;
    if (workspaceError) throw sshGitError(...workspaceError, details);
    if (exitCode === 'ENOENT') throw sshGitError('ASTRAGIT_SSH_WORKSPACE_CLIENT_MISSING', '系统找不到 OpenSSH 客户端。');
    if (error?.killed) {
      throw sshGitError('ASTRAGIT_SSH_WORKSPACE_TIMEOUT', '远程 Git 请求超时，请刷新工作区。', details, 504);
    }
    if (exitCode === 255) {
      if (start < 0 && /Permission denied \([^\n]+\)|Too many authentication failures/iu.test(result.stderr)) {
        throw sshGitError('ASTRAGIT_SSH_WORKSPACE_AUTH_REQUIRED', 'SSH 未能完成自动登录，请使用开发机的认证方式重试。', details, 401);
      }
      throw sshGitError('ASTRAGIT_SSH_WORKSPACE_CONNECTION', 'SSH 连接失败，请在终端核对主机认证及连接状态。', details, 502);
    }
    throw sshGitError('ASTRAGIT_SSH_WORKSPACE_PROTOCOL', '远程 SSH 会话未完成 Git 请求，请检查远程 Shell 及 Git。', details, 502);
  }
  const root = output.subarray(0, -1).toString('utf8');
  if (start < 0 || output.at(-1) !== 0 || (windows && windowsReply?.exitCode === undefined)
    || !isSshWorkspacePath(root) || isSshWindowsWorkspacePath(root) !== windows) {
    throw sshGitError('ASTRAGIT_SSH_WORKSPACE_PROTOCOL', '远程 SSH 会话未返回完整的工作区响应。', undefined, 502);
  }
  return { host: location.host, path: root };
}
