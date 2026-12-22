// 仅由官方插件宿主启动。模型调用经父进程代理，不接收 Astra 的服务凭据。
import { fileURLToPath } from 'node:url';
import { Writable } from 'node:stream';
import { startGitServer, type RunningGitServer } from './index.js';

type Start = { type: 'start'; api: number; dataDirectory: string; root: string; name: string; apiToken: string };
// 资源根从当前进程的签名入口推导，不使用系统环境变量或宿主内置资源。
if (process.env.ASTRA_GIT_RUNTIME === '1') {
  Object.assign(process, { astraGitResources: fileURLToPath(new URL('../../../../', import.meta.url)) });
}
type Message = { type: 'probe' } | Start | { type: 'close' } | { type: 'abort'; id: number }
  | { type: 'modelResult'; id: number; result: unknown; error?: string; delta?: string }
  | { type: 'ack'; id: number }
  | { type: 'file'; id: number; method: 'resolve' | 'preview' | 'archive'; args: unknown[] };
type Port = { postMessage(value: unknown): void; on(event: 'message', listener: (event: { data: Message }) => void): void };
const port = (process as NodeJS.Process & { parentPort?: Port }).parentPort;
if (!port && !process.send) throw Error('缺少工作台进程通道');
function send(value: object) {
  if (port) port.postMessage(value);
  else process.send!(value);
}
let server: RunningGitServer | undefined;
let project: string;
let started = false;
let serial = 0;
const models = new Map<number, { resolve: (result: unknown) => void; reject: (error: Error) => void; delta?: (text: string) => void }>();
const jobs = new Map<number, AbortController>();
const drains = new Map<number, (error?: Error) => void>();

async function model<T>(task: unknown, signal: AbortSignal, delta?: (text: string) => void) {
  signal.throwIfAborted();
  const id = ++serial;
  const abort = () => {
    models.get(id)?.reject(new Error('模型请求已取消'));
    send({ type: 'cancelModel', id });
  };
  signal.addEventListener('abort', abort, { once: true });
  try {
    return await new Promise<unknown>((resolve, reject) => {
      models.set(id, { resolve, reject, delta });
      send({ type: 'model', id, task });
    }) as T;
  } finally {
    models.delete(id);
    signal.removeEventListener('abort', abort);
  }
}

async function run(input: Message) {
  if (input.type === 'probe') {
    await import('node:sqlite');
    send({ type: 'available', api: 1 });
    return;
  }
  if (input.type === 'close') {
    for (const job of jobs.values()) job.abort();
    await server?.close();
    process.exit(0);
  }
  if (input.type === 'start') {
    if (started || input.api !== 1) throw Error('不兼容的插件接口');
    started = true;
    server = await startGitServer({
      dataDirectory: input.dataDirectory, projectRoot: input.root, apiToken: input.apiToken,
      hostModels: {
        list: () => model(null, AbortSignal.timeout(30000)),
        generate: (task, signal, events) => model(task, signal, events.onText),
      },
    });
    project = server.projects.create({ localPath: input.root, name: input.name }).id;
    send({ type: 'ready', api: 1, project, baseUrl: server.baseUrl });
    return;
  }
  const { id } = input;
  if (input.type === 'modelResult') {
    const request = models.get(id);
    if (input.error) request?.reject(new Error(input.error));
    else if (input.delta !== undefined) request?.delta?.(input.delta);
    else request?.resolve(input.result);
    return;
  }
  if (input.type === 'ack') return drains.get(id)?.();
  if (input.type === 'abort') {
    jobs.get(id)?.abort();
    drains.get(id)?.(new Error('已取消'));
    return;
  }
  if (!server || !project) throw Error('工作台尚未就绪');
  const job = new AbortController();
  jobs.set(id, job);
  try {
    const [repo, path, intent] = input.args as [string, string, Parameters<RunningGitServer['resolveGitFileLocation']>[3]];
    const archive = input.args[1] as Parameters<RunningGitServer['previewGitArchive']>[2];
    let result;
    if (input.method === 'resolve') result = await server.resolveGitFileLocation(project, repo, path, intent);
    else if (input.method === 'preview') result = await server.previewGitArchive(project, repo, archive, job.signal);
    else {
      // 等宿主文件写入完成才发送下一块，避免大仓库导出时积压内存。
      const stream = new Writable({
        write(chunk, _encoding, done) {
          if (job.signal.aborted) return done(new Error('已取消'));
          drains.set(id, error => { drains.delete(id); done(error); });
          send({ type: 'chunk', id, chunk });
        },
      });
      result = await server.writeGitArchive(project, repo, archive, stream, job.signal);
    }
    send({ type: 'result', id, result });
  } catch (error) {
    send({ type: 'result', id, error: error instanceof Error ? error.message : '文件操作失败' });
  } finally {
    jobs.delete(id);
    drains.delete(id);
  }
}
function receive(input: Message) {
  void run(input).catch(() => process.exit(1));
}
if (port) port.on('message', event => receive(event.data));
else {
  process.on('message', receive);
  process.once('disconnect', () => receive({ type: 'close' }));
}
