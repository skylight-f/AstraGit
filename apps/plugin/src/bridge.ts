import type { LocalApiHostReply } from '../../desktop/src/renderer/api/localApiTransport.js';

/** 沙箱只有专属端口，不接收令牌或服务地址。 */
export function connect(port: MessagePort) {
  let sequence = 0;
  const pending = new Map<number, (message: { result?: unknown; error?: string; chunk?: Uint8Array }) => void>();
  port.onmessage = ({ data }) => pending.get(data.id)?.(data);
  window.addEventListener('pagehide', () => {
    for (const finish of pending.values()) finish({ error: 'closed' });
    port.close();
  }, { once: true });
  function request<T>(method: string, value?: unknown, signal?: AbortSignal | null, onChunk?: (chunk: Uint8Array, abort: () => void) => void): Promise<T> {
    const id = ++sequence;
    return new Promise((resolve, reject) => {
      signal?.throwIfAborted();
      const abort = () => {
        if (!pending.delete(id)) return;
        signal?.removeEventListener('abort', abort);
        reject(signal?.reason ?? new DOMException('Stream cancelled', 'AbortError'));
        port.postMessage({ type: 'abort', id });
      };
      signal?.addEventListener('abort', abort, { once: true });
      pending.set(id, ({ result, error, chunk }) => {
        if (chunk) { onChunk?.(chunk, abort); return; }
        pending.delete(id);
        signal?.removeEventListener('abort', abort);
        if (error) reject(new Error(error));
        else resolve(result as T);
      });
      try { port.postMessage({ id, method, value }); }
      catch (error) {
        pending.delete(id);
        signal?.removeEventListener('abort', abort);
        reject(error);
      }
    });
  }
  function requestViaHost(path: string, init: RequestInit) {
    const headers = init.headers instanceof Headers ? init.headers : new Headers(init.headers);
    const value = { path, verb: init.method ?? 'GET', body: init.body, key: headers.get('idempotency-key') };
    return new Promise<Response | LocalApiHostReply>((resolve, reject) => {
      let stream: ReadableStreamDefaultController<Uint8Array> | undefined;
      let cancelled = false;
      void request<LocalApiHostReply>('git', value, init.signal, (chunk, abort) => {
        if (cancelled) return;
        if (!stream) {
          const body = new ReadableStream<Uint8Array>({
            start(controller) { stream = controller; },
            cancel() { cancelled = true; abort(); },
          });
          resolve(new Response(body));
        }
        stream!.enqueue(chunk);
      }).then(reply => {
        if (!stream) resolve(reply);
        else if (!cancelled) stream.close();
      }, error => {
        if (!stream) reject(error);
        else if (!cancelled) stream.error(error);
      });
    });
  }
  return { request, requestViaHost };
}

/** 不透明来源没有浏览器存储。仅同步当前插件自己的偏好与草稿。 */
export function installPreferences(port: MessagePort, preferences: Record<string, string>) {
  const values = new Map(Object.entries(preferences));
  const storage: Storage = {
    get length() { return values.size; },
    key: index => Array.from(values.keys())[index] ?? null,
    getItem: key => values.get(key) ?? null,
    setItem(key, value) {
      const next = String(value);
      if (values.get(key) === next) return;
      values.set(key, next);
      port.postMessage({ type: 'preference', key, value: next });
    },
    removeItem(key) {
      if (!values.delete(key)) return;
      port.postMessage({ type: 'preference', key, value: null });
    },
    clear() { for (const key of values.keys()) storage.removeItem(key); },
  };
  Object.defineProperty(window, 'localStorage', { value: storage });
}
