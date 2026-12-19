/** 沙箱只有专属端口，不接收令牌或服务地址。 */
export function connect(port: MessagePort) {
  let sequence = 0;
  const pending = new Map<number, (message: { result?: unknown; error?: string; chunk?: Uint8Array }) => void>();
  port.onmessage = ({ data }) => pending.get(data.id)?.(data);
  window.addEventListener('pagehide', () => {
    for (const finish of pending.values()) finish({ error: 'closed' });
    port.close();
  }, { once: true });
  function request<T>(method: string, value?: unknown, signal?: AbortSignal | null, stream?: ReadableStreamDefaultController<Uint8Array>, start?: () => void): Promise<T> {
    const id = ++sequence;
    return new Promise((resolve, reject) => {
      signal?.throwIfAborted();
      const abort = () => {
        port.postMessage({ type: 'abort', id });
        pending.delete(id);
        stream?.error(signal?.reason);
        reject(signal?.reason);
      };
      signal?.addEventListener('abort', abort, { once: true });
      pending.set(id, ({ result, error, chunk }) => {
        if (chunk) { start?.(); stream?.enqueue(chunk); return; }
        pending.delete(id);
        signal?.removeEventListener('abort', abort);
        if (error) { stream?.error(new Error(error)); reject(new Error(error)); }
        else { stream?.close(); resolve(result as T); }
      });
      port.postMessage({ id, method, value });
    });
  }
  async function requestViaHost(path: string, init: RequestInit) {
    const headers = new Headers(init.headers);
    const value = { path, verb: init.method ?? 'GET', body: init.body, key: headers.get('idempotency-key') };
    let controller!: ReadableStreamDefaultController<Uint8Array>;
    const body = new ReadableStream<Uint8Array>({ start(c) { controller = c; } });
    return new Promise<Response>((resolve, reject) => {
      let started = false;
      const start = () => {
        if (!started) { started = true; resolve(new Response(body)); }
      };
      void request<{ status: number; data?: Uint8Array; retryAfter?: string }>('git', value, init.signal, controller, start)
        .then(reply => {
          if (!started) resolve(new Response(reply.data?.length ? new Uint8Array(reply.data) : null, {
            status: reply.status,
            headers: {
              ...(reply.retryAfter ? { 'retry-after': reply.retryAfter } : {}),
              ...(!reply.data?.length ? { 'content-length': '0' } : {}),
            },
          }));
        }).catch(reject);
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
      values.set(key, String(value));
      port.postMessage({ type: 'preference', key, value: String(value) });
    },
    removeItem(key) {
      values.delete(key);
      port.postMessage({ type: 'preference', key, value: null });
    },
    clear() { for (const key of values.keys()) storage.removeItem(key); },
  };
  Object.defineProperty(window, 'localStorage', { value: storage });
}
