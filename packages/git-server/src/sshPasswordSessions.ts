import { execFile, spawn, type ChildProcess } from 'node:child_process';
import { lstat, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout as delay } from 'node:timers/promises';
import { promisify } from 'node:util';
import { projectError } from './projectStore.js';

const exec = promisify(execFile);
const ssh = '/usr/bin/ssh';
export const sshPasswordLoginScript = String.raw`
log_user 0
set timeout 16
spawn -noecho /usr/bin/ssh -M -N -T -S $env(ASTRAGIT_SSH_SESSION_SOCKET) \
  -o ControlPersist=no -o BatchMode=no -o ConnectTimeout=8 \
  -o PreferredAuthentications=password -o NumberOfPasswordPrompts=1 \
  -o StrictHostKeyChecking=yes -o UpdateHostKeys=no \
  -o ClearAllForwardings=yes -o RemoteCommand=none \
  -o ServerAliveInterval=10 -o ServerAliveCountMax=2 -- $env(ASTRAGIT_SSH_SESSION_HOST)
fconfigure stdin -encoding utf-8 -translation lf
fconfigure $spawn_id -encoding utf-8
expect {
  -re {([^\r\n]+)'s password:[ \t]*$} {
    if {$expect_out(1,string) ne $env(ASTRAGIT_SSH_PASSWORD_TARGET)} { exit 14 }
    puts "password"
    flush stdout
    if {[gets stdin password] < 1} { exit 11 }
    send -- "$password\r"
    unset password
    set timeout -1
    exp_continue
  }
  -nocase -re {permission denied} { exit 11 }
  -nocase -re {host key verification failed} { exit 12 }
  eof { exit 13 }
  timeout { exit 15 }
}
`;

interface PasswordSession {
  socket: string;
  child: ChildProcess;
  finished: Promise<void>;
}

/** Keep only the authenticated OpenSSH control socket after a password is used. */
export class SshPasswordSessions {
  private readonly sessions = new Map<string, PasswordSession>();
  private readonly connecting = new Set<string>();

  socketFor(host: string): string | undefined {
    return this.sessions.get(host)?.socket;
  }

  async login(host: string, password: string, signal: AbortSignal): Promise<void> {
    if (process.platform === 'win32') throw passwordUnavailable();
    if (this.connecting.has(host)) throw projectError('ASTRAGIT_SSH_WORKSPACE_BUSY', '此 SSH 主机正在登录，请稍候。');
    this.connecting.add(host);
    try {
      const existing = this.sessions.get(host);
      if (existing) {
        if (await checkSession(host, existing.socket, signal)) return;
        await stopSession(host, existing);
      }
      const target = await passwordTarget(host, signal);
      // OpenSSH appends a random suffix while binding its Unix socket.
      const root = Buffer.byteLength(join(tmpdir(), 'astragit-ssh-xxxxxx', 'c')) <= 85 ? tmpdir() : '/tmp';
      const directory = await mkdtemp(join(root, 'astragit-ssh-'));
      await this.open(host, target, directory, password, signal);
    } finally {
      this.connecting.delete(host);
    }
  }

  private async open(host: string, target: string, directory: string, password: string, signal: AbortSignal): Promise<void> {
    let ready = false;
    let session: PasswordSession | undefined;
    let secret: string | undefined = password;
    let failure: Error | undefined;
    try {
      signal.throwIfAborted();
      const socket = join(directory, 'c');
      const child = spawn('/usr/bin/expect', ['-N', '-n', '-c', sshPasswordLoginScript], {
        stdio: ['pipe', 'pipe', 'ignore'],
        env: { ...process.env, LANG: 'C', LC_ALL: 'C', SSH_ASKPASS_REQUIRE: 'never', ASTRAGIT_SSH_SESSION_HOST: host,
          ASTRAGIT_SSH_SESSION_SOCKET: socket, ASTRAGIT_SSH_PASSWORD_TARGET: target },
      });
      const prompts = createInterface({ input: child.stdout });
      child.stdin.on('error', () => { /* The process exit reports the failure. */ });
      prompts.once('line', line => {
        if (line === 'password' && secret !== undefined && !signal.aborted) child.stdin.end(secret + '\n', 'utf8');
        secret = undefined;
      });
      child.once('error', error => {
        failure = (error as NodeJS.ErrnoException).code === 'ENOENT'
          ? passwordUnavailable()
          : projectError('ASTRAGIT_SSH_WORKSPACE_CONNECTION', '无法启动 SSH 登录。');
      });
      const finished = new Promise<void>(resolve => child.once('close', code => {
        prompts.close();
        failure ??= loginFailure(code);
        if (this.sessions.get(host)?.child === child) this.sessions.delete(host);
        void removeSessionDirectory(directory).finally(resolve);
      }));
      session = { socket, child, finished };

      const deadline = Date.now() + 20_000;
      while (!failure && Date.now() < deadline) {
        signal.throwIfAborted();
        const info = await lstat(socket).catch(() => null);
        if (info?.isSocket() && !failure && await checkSession(host, socket, signal) && !failure) {
          signal.throwIfAborted();
          this.sessions.set(host, session);
          ready = true;
          return;
        }
        await delay(80);
      }
      throw failure ?? loginFailure(15);
    } finally {
      secret = undefined;
      if (ready) {
        const input = session?.child.stdin;
        if (input && !input.writableEnded) input.end();
      }
      else if (session) await stopSession(host, session);
      else await removeSessionDirectory(directory);
    }
  }

  async close(): Promise<void> {
    await Promise.all([...this.sessions].map(([host, session]) => stopSession(host, session)));
  }
}

async function checkSession(host: string, socket: string, signal: AbortSignal): Promise<boolean> {
  try {
    await exec(ssh, ['-S', socket, '-O', 'check', '--', host], { timeout: 1500, signal });
    return true;
  } catch {
    signal.throwIfAborted();
    return false;
  }
}

async function passwordTarget(host: string, signal: AbortSignal): Promise<string> {
  try {
    const { stdout } = await exec(ssh, ['-G', '-T', '-o', 'RemoteCommand=none', '--', host], { timeout: 8_000, signal });
    const login = /^user (\S+)$/mu.exec(stdout)?.[1];
    const address = /^hostname (\S+)$/mu.exec(stdout)?.[1];
    if (login && address) return `${login.slice(0, 30)}@${address.slice(0, 128)}`;
  } catch (error) {
    signal.throwIfAborted();
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') throw passwordUnavailable();
  }
  throw projectError('ASTRAGIT_SSH_WORKSPACE_CONNECTION', '无法读取此主机的 SSH 登录配置。');
}

async function stopSession(host: string, { socket, child, finished }: PasswordSession): Promise<void> {
  if ((await lstat(socket).catch(() => null))?.isSocket()) {
    await exec(ssh, ['-S', socket, '-O', 'exit', '--', host], { timeout: 1_500 }).catch(() => {});
  }
  if (child.exitCode === null && child.signalCode === null) child.kill();
  await finished;
}

function removeSessionDirectory(path: string) {
  return rm(path, { recursive: true, force: true }).catch(() => {});
}

function passwordUnavailable() {
  return projectError('ASTRAGIT_SSH_WORKSPACE_PASSWORD_UNAVAILABLE', '当前系统无法从 AstraGit 发起 SSH 密码登录。');
}

function loginFailure(code: number | null) {
  switch (code) {
    case 11: return projectError('ASTRAGIT_SSH_WORKSPACE_PASSWORD_REJECTED', '开发机拒绝了 SSH 密码，请核对后重试。');
    case 12: return projectError('ASTRAGIT_SSH_WORKSPACE_HOST_KEY_REQUIRED', '请先在本机终端核对开发机的 SSH 主机密钥。');
    case 14: return projectError('ASTRAGIT_SSH_WORKSPACE_PASSWORD_TARGET_CHANGED', 'SSH 要求为另一个主机输入密码，请先检查跳板机配置。');
    case 15: return projectError('ASTRAGIT_SSH_WORKSPACE_TIMEOUT', '等待 SSH 登录超时，请检查连接后重试。');
    default: return projectError('ASTRAGIT_SSH_WORKSPACE_CONNECTION', 'SSH 登录会话已结束，请检查开发机连接。');
  }
}
