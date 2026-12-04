/// <reference lib="es2024.promise" />

import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import type { Writable } from 'node:stream';
import { redactGitOutput } from '@astragit/git-core';
import type { SshGitAppProject } from './projectStore.js';
import { loadSshWorkbenchBundle } from './sshWorkbenchBundle.js';
import { readSshFrames, sshWorkbenchReadOnly, writeSshFrame, type SshWorkbenchCall } from './sshWorkbenchProtocol.js';

const launcher = `
const input = require('node:readline').createInterface({ input: process.stdin, crlfDelay: Infinity, terminal: false });
const lines = input[Symbol.asyncIterator]();
lines.next().then(({ value }) => import('data:text/javascript;base64,' + value))
  .then(module => module.boot(lines)).catch(error => { console.error(error.message); process.exitCode = 1; });
`;
// The command contains only shipped code. Project paths are sent as data on stdin.
const remoteCommand = `node -e "eval(Buffer.from('${Buffer.from(launcher).toString('base64')}','base64').toString())"`;

function failure(code: string, message: string, details?: string, statusCode = 502) {
  return Object.assign(new Error(message), { code, statusCode, ...(details ? { details } : {}) });
}

interface PendingCall {
  resolve(value: unknown): void;
  reject(error: unknown): void;
  output?: Writable;
  readOnly: boolean;
}

class SshWorkbenchConnection {
  private readonly child;
  private readonly calls = new Map<number, PendingCall>();
  private readonly ready = Promise.withResolvers<void>();
  private readonly exited = Promise.withResolvers<void>();
  private nextId = 0;
  private stderr = '';
  private startupError: unknown;
  private readyForCalls = false;

  constructor(project: SshGitAppProject, controlPath: string | undefined, onClose: () => void) {
    const child = this.child = spawn('ssh', [
      '-T', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=8',
      '-o', 'ServerAliveInterval=10', '-o', 'ServerAliveCountMax=2', '-o', 'RemoteCommand=none',
      '-o', 'ClearAllForwardings=yes', '-o', 'ForwardAgent=no', '-o', 'PermitLocalCommand=no',
      ...(controlPath ? ['-S', controlPath, '-o', 'ControlMaster=no'] : []),
      '--', project.ssh.host, remoteCommand,
    ], { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    const startupTimer = setTimeout(() => {
      this.startupError = failure('ASTRAGIT_SSH_WORKSPACE_TIMEOUT', '启动远程工作台超时，请刷新后重试。', undefined, 504);
      child.kill();
    }, 60_000);
    startupTimer.unref();
    void this.ready.promise.catch(() => undefined);
    child.stdin.on('error', () => { /* SSH exit settles the pending requests. */ });
    child.stderr.setEncoding('utf8').on('data', (text: string) => { this.stderr = (this.stderr + text).slice(-8000); });
    child.once('error', error => {
      this.startupError = (error as NodeJS.ErrnoException).code === 'ENOENT'
        ? failure('ASTRAGIT_SSH_WORKSPACE_CLIENT_MISSING', '系统找不到 OpenSSH 客户端。') : error;
    });
    child.once('close', () => {
      clearTimeout(startupTimer);
      this.ready.reject(this.connectionFailure());
      for (const pending of this.calls.values()) {
        const error = pending.readOnly ? this.connectionFailure() : failure('ASTRAGIT_SSH_WORKSPACE_WRITE_UNKNOWN', 'SSH 连接中断，Git 操作的结果尚未确认。请刷新后核对远程状态。', undefined, 409);
        pending.reject(error);
      }
      this.calls.clear();
      this.exited.resolve();
      onClose();
    });
    void this.exchange(project, () => clearTimeout(startupTimer)).catch(error => {
      if ((error as NodeJS.ErrnoException).code !== 'EPIPE') this.startupError ??= error;
      child.kill();
    });
  }

  private connectionFailure() {
    if (this.startupError) return this.startupError;
    const details = redactGitOutput(this.stderr).trim();
    if (/permission denied \([^\n]+\)|too many authentication failures/iu.test(details)) {
      return failure('ASTRAGIT_SSH_WORKSPACE_AUTH_REQUIRED', 'SSH 未能完成自动登录，请重新登录开发机。', details, 401);
    }
    if (!this.readyForCalls && /node[^\n]*(?:not found|not recognized|无法识别|不是内部或外部命令)/iu.test(details)) {
      return failure('ASTRAGIT_SSH_WORKSPACE_NODE_REQUIRED', '开发机的 SSH 会话需要在 PATH 中提供 Node.js 22.14 或更新版本。', details);
    }
    return failure('ASTRAGIT_SSH_WORKSPACE_CONNECTION', 'SSH 工作台连接已断开，请刷新项目并核对 Git 状态。', details);
  }

  private async exchange(project: SshGitAppProject, onReady: () => void) {
    const boot = await readFile(new URL('sshWorkbenchBootstrap.js', import.meta.url));
    if (this.child.stdin.destroyed) return;
    await new Promise<void>((resolve, reject) => {
      this.child.stdin.write(boot.toString('base64') + '\n', error => error ? reject(error) : resolve());
    });
    for await (const frame of readSshFrames(this.child.stdout)) {
      if (frame.type === 'hello') {
        const { digest } = await loadSshWorkbenchBundle();
        const { ssh, ...record } = project;
        await writeSshFrame(this.child.stdin, { digest, project: { ...record, localPath: ssh.path } });
      } else if (frame.type === 'bundle') {
        const { contents } = await loadSshWorkbenchBundle();
        await writeSshFrame(this.child.stdin, { contents });
      } else if (frame.type === 'ready') {
        this.readyForCalls = true;
        onReady();
        this.ready.resolve();
      } else if (frame.type === 'failure' && frame.id === undefined) {
        this.startupError = this.remoteError(frame.error);
        this.ready.reject(this.startupError);
      } else if ('id' in frame && typeof frame.id === 'number') {
        const pending = this.calls.get(frame.id);
        if (!pending) continue;
        if (frame.type === 'chunk') {
          if (!pending.output) throw new Error('Unexpected SSH workbench stream.');
          try {
            const output = pending.output;
            await new Promise<void>((resolve, reject) => {
              output.write(Buffer.from(frame.data, 'base64'), error => error ? reject(error) : resolve());
            });
          } catch (error) {
            this.calls.delete(frame.id);
            pending.reject(error);
            void writeSshFrame(this.child.stdin, { id: frame.id, cancel: true }).catch(() => undefined);
          }
        } else {
          this.calls.delete(frame.id);
          if (frame.type === 'result') pending.resolve(frame.value);
          else pending.reject(this.remoteError(frame.error));
        }
      }
    }
  }

  private remoteError(diagnostics: Record<string, unknown>) {
    const { code, message, statusCode, ...rest } = diagnostics;
    return Object.assign(failure(
      typeof code === 'string' ? code : 'ASTRAGIT_SSH_WORKSPACE_PROTOCOL',
      typeof message === 'string' ? redactGitOutput(message) : '无法完成远程工作台请求。',
      undefined, typeof statusCode === 'number' && statusCode >= 400 && statusCode <= 599 ? statusCode : 502,
    ), rest);
  }

  async waitUntilReady(signal: AbortSignal): Promise<void> {
    signal.throwIfAborted();
    const cancelled = Promise.withResolvers<never>();
    const onAbort = () => cancelled.reject(signal.reason);
    signal.addEventListener('abort', onAbort, { once: true });
    try { await Promise.race([this.ready.promise, cancelled.promise]); }
    finally { signal.removeEventListener('abort', onAbort); }
  }

  async call<T>(call: SshWorkbenchCall, signal?: AbortSignal, output?: Writable): Promise<T> {
    signal?.throwIfAborted();
    const abort = Promise.withResolvers<never>();
    const onAbort = () => abort.reject(signal?.reason);
    signal?.addEventListener('abort', onAbort, { once: true });
    let id: number | undefined;
    try {
      await Promise.race([this.ready.promise, abort.promise]);
      signal?.throwIfAborted();
      if (this.child.stdin.destroyed || this.child.stdin.writableEnded) throw this.connectionFailure();
      id = ++this.nextId;
      const result = Promise.withResolvers<unknown>();
      this.calls.set(id, { ...result, output, readOnly: sshWorkbenchReadOnly(call) });
      const sent = writeSshFrame(this.child.stdin, { id, call }).catch(() => { throw this.connectionFailure(); });
      const [, value] = await Promise.race([Promise.all([sent, result.promise]), abort.promise]);
      return value as T;
    } finally {
      signal?.removeEventListener('abort', onAbort);
      if (id !== undefined && this.calls.delete(id) && signal?.aborted) {
        void writeSshFrame(this.child.stdin, { id, cancel: true }).catch(() => undefined);
      }
    }
  }

  async close() {
    this.child.stdin.end();
    const force = setTimeout(() => this.child.kill(), 5000);
    force.unref();
    try { await this.exited.promise; }
    finally { clearTimeout(force); }
  }
}

export class SshWorkbenchConnections {
  private readonly connections = new Map<string, SshWorkbenchConnection>();
  private closing = false;

  constructor(private readonly socketFor: (host: string) => string | undefined) {}

  async prepare(project: SshGitAppProject, signal: AbortSignal): Promise<void> {
    signal.throwIfAborted();
    await this.connectionFor(project).waitUntilReady(signal);
  }

  async call<T>(project: SshGitAppProject, request: SshWorkbenchCall, signal?: AbortSignal, output?: Writable): Promise<T> {
    signal?.throwIfAborted();
    return this.connectionFor(project).call<T>(request, signal, output);
  }

  private connectionFor(project: SshGitAppProject): SshWorkbenchConnection {
    if (this.closing) throw failure('ASTRAGIT_SSH_WORKSPACE_CONNECTION', 'SSH 工作台正在关闭。');
    let connection = this.connections.get(project.id);
    if (!connection) {
      connection = new SshWorkbenchConnection(project, this.socketFor(project.ssh.host), () => {
        if (this.connections.get(project.id) === connection) this.connections.delete(project.id);
      });
      this.connections.set(project.id, connection);
    }
    return connection;
  }

  async closeProject(id: string) {
    const connection = this.connections.get(id);
    if (connection) await connection.close();
  }

  async close() {
    this.closing = true;
    await Promise.all([...this.connections.values()].map(connection => connection.close()));
  }
}

