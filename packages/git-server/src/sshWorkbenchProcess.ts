import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { realpath } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { Writable } from 'node:stream';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { getGitRepositoryContext, redactGitOutput } from '@astragit/git-core';
import { startGitServer } from './index.js';
import { gitFailureDiagnostics } from './projectGitWorkbenchService.js';
import type { LocalGitAppProject } from './projectStore.js';
import { createFileSecretStore } from './securityCore.js';
import { sshFramePrefix, sshWorkbenchReadOnly, writeSshFrame, type SshWorkbenchCall } from './sshWorkbenchProtocol.js';

/** Same project service as the desktop, reachable only through the SSH process pipes. */
export async function serveSshWorkbench(project: LocalGitAppProject, storage: string, lines: AsyncIterator<string>) {
  for (const key of ['GIT_DIR', 'GIT_COMMON_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_NAMESPACE', 'GIT_EXTERNAL_DIFF', 'GIT_DIFF_OPTS']) delete process.env[key];
  process.env.GIT_TERMINAL_PROMPT = '0';
  if (process.platform === 'win32') {
    const additionalPaths = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Programs')]
      .flatMap(path => path ? [join(path, 'Git', 'cmd')] : []);
    process.env.PATH = [process.env.PATH, ...additionalPaths].filter(Boolean).join(';');
  }
  try { await promisify(execFile)('git', ['--version'], { timeout: 8000, windowsHide: true }); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    throw Object.assign(new Error('找不到开发机上的 Git，请检查 SSH 会话的 PATH。'), { code: 'ASTRAGIT_SSH_WORKSPACE_GIT_MISSING' });
  }
  const context = await getGitRepositoryContext(project.localPath);
  const root = context.isRepository ? await realpath(context.topLevel) : null;
  if (!root || comparablePath(root) !== comparablePath(project.localPath)) {
    throw Object.assign(new Error('远程目录已变化，或不再是 Git 工作区的根目录。'), { code: 'ASTRAGIT_SSH_WORKSPACE_MOVED' });
  }
  const lease = new DatabaseSync(join(storage, 'workspace-lock.db'));
  try {
    try { lease.exec('BEGIN IMMEDIATE'); }
    catch {
      throw Object.assign(new Error('该开发机上已有此工作台会话，请等待上一个会话结束后刷新。'), { code: 'ASTRAGIT_SSH_WORKSPACE_BUSY' });
    }
    const server = await startGitServer({
      dataDirectory: storage,
      projectRoot: root,
      apiToken: randomBytes(32).toString('hex'),
      secretStore: createFileSecretStore(join(storage, 'secrets.json')),
      sshProject: { ...project, localPath: root },
    });
    const active = new Map<number, { controller: AbortController; done: Promise<void>; canAbort: boolean }>();
    const send = (frame: unknown) => writeSshFrame(process.stdout, frame);
    try {
      await send({ type: 'ready' });
      for (let item = await lines.next(); !item.done; item = await lines.next()) {
        if (!item.value.startsWith(sshFramePrefix) || item.value.length > 100 * 1024 * 1024) throw new Error('Invalid SSH workbench request.');
        const frame = JSON.parse(item.value.slice(sshFramePrefix.length)) as { id: number; cancel?: boolean; call?: SshWorkbenchCall };
        if (!Number.isSafeInteger(frame.id) || frame.id < 1) throw new Error('Invalid SSH workbench request identity.');
        const pending = active.get(frame.id);
        if (frame.cancel) {
          if (pending?.canAbort) pending.controller.abort();
          continue;
        }
        const call = frame.call;
        if (!call || pending) throw new Error('Invalid SSH workbench call.');
        const controller = new AbortController();
        // Mutations are owned by the command service even if the UI loses its connection.
        const canAbort = sshWorkbenchReadOnly(call);
        const done = (async () => {
          try {
            if (comparablePath(await realpath(project.localPath)) !== comparablePath(root)) {
              throw Object.assign(new Error('远程目录指向已变化，请重新连接工作区。'), { code: 'ASTRAGIT_SSH_WORKSPACE_MOVED' });
            }
            const output = call.kind === 'archive' ? new Writable({
              write(chunk: Buffer, _encoding, callback) {
                void send({ type: 'chunk', id: frame.id, data: chunk.toString('base64') }).then(() => callback(), callback);
              },
            }) : undefined;
            const value = await server.sshCall!(call, canAbort ? controller.signal : undefined, output);
            await send({ type: 'result', id: frame.id, value });
          } catch (reason) {
            const error = reason as { code?: string; statusCode?: number; message?: string };
            await send({ type: 'failure', id: frame.id, error: {
              ...gitFailureDiagnostics(error),
              code: error.code,
              statusCode: error.statusCode,
              message: redactGitOutput(error.message ?? String(reason)),
            } }).catch(() => undefined);
          } finally { active.delete(frame.id); }
        })();
        active.set(frame.id, { controller, done, canAbort });
      }
    } finally {
      for (const request of active.values()) if (request.canAbort) request.controller.abort();
      await Promise.allSettled([...active.values()].map(request => request.done));
      await server.close();
    }
  } finally { lease.close(); }
}

function comparablePath(path: string) {
  return process.platform === 'win32' ? path.replaceAll('\\', '/').toLowerCase() : path;
}
