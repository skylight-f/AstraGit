import { execFile } from 'node:child_process';
import { homedir } from 'node:os';
import { promisify } from 'node:util';
import { gitHttpCredentialTarget, isGitCredentialField, type GitHttpCredential } from './gitHttpCredentials.js';
import { projectError } from './projectStore.js';

const execute = promisify(execFile);

/** Resolve credentials with the desktop's configured Git helpers. Never return their raw output to an API caller. */
export async function readLocalGitCredential(url: string, signal: AbortSignal, env: NodeJS.ProcessEnv = process.env): Promise<Pick<GitHttpCredential, 'username' | 'password'>> {
  const target = isGitCredentialField(url, 4096) ? gitHttpCredentialTarget(url) : null;
  if (!target) throw projectError('ASTRAGIT_GIT_REMOTE_SIGN_IN_INVALID', '请输入有效的 HTTP 或 HTTPS Git 远端地址。');
  signal.throwIfAborted();
  const unavailable = () => projectError('ASTRAGIT_GIT_LOCAL_CREDENTIAL_UNAVAILABLE', '本机 Git 未返回此远端的可用凭据。可切换到手动输入。');
  const fill = execute('git', ['-c', 'credential.interactive=false', 'credential', 'fill'], {
    cwd: homedir(), encoding: 'utf8', windowsHide: true, timeout: 12_000, maxBuffer: 64 * 1024, signal,
    env: {
      ...env,
      GIT_DIR: undefined, GIT_WORK_TREE: undefined, GIT_COMMON_DIR: undefined,
      GIT_TERMINAL_PROMPT: '0', GIT_ASKPASS: 'false', GCM_INTERACTIVE: 'never',
      GIT_TRACE: '0', GIT_TRACE_CURL: '0', GIT_CURL_VERBOSE: undefined, GCM_TRACE: '0',
    },
  });
  fill.child.stdin?.on('error', () => { /* The Git process reports the failure. */ });
  fill.child.stdin?.end(`protocol=${target.protocol}\nhost=${target.host}\npath=${target.path}\n\n`);
  let stdout: string;
  try { ({ stdout } = await fill); }
  catch {
    signal.throwIfAborted();
    throw unavailable();
  }
  signal.throwIfAborted();
  const fields = new Map(stdout.split(/\r?\n/u).flatMap(line => {
    const equals = line.indexOf('=');
    return equals > 0 ? [[line.slice(0, equals), line.slice(equals + 1)] as const] : [];
  }));
  const username = fields.get('username');
  const password = fields.get('password');
  const path = fields.get('path');
  if (fields.get('protocol') !== target.protocol || fields.get('host') !== target.host || (path !== undefined && path !== target.path)
    || !isGitCredentialField(username, 256) || !username.trim() || !isGitCredentialField(password, 4096)) throw unavailable();
  return { username, password };
}
