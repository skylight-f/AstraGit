/** 本机 API 传输端口：只负责 token、JSON 请求与 NDJSON 流，不承载会话导航追踪。 */
export interface LocalApiTransport {
  readonly protocol: 'astragit-local-api-v1';
  request<T>(path: string, init?: RequestInit, options?: { readOnly?: boolean }): Promise<T>;
  requestStream<T>(path: string, init: RequestInit, onEvent: (event: T) => void, options?: { timeoutMs?: number }): Promise<void>;
}

export interface LocalApiHostReply {
  status: number;
  data?: Uint8Array;
  retryAfter?: string;
}

export interface LocalApiConnection {
  requestViaHost?: (path: string, init: RequestInit) => Promise<Response | LocalApiHostReply>;
  baseUrl: string;
  apiToken: string;
}

export interface AstraGitClientPerformanceSpan {
  traceId: string;
  attempt: number;
  operation: string;
  statusCode: number | null;
  success: boolean;
  durationMs: number | null;
  responseWaitMs: number | null;
  responseParseMs: number | null;
  responseBytes: number | null;
}

export class AstraGitApiError extends Error {
  readonly retryAfterMs?: number;
  readonly status: number;
  readonly error: string | null;
  readonly recoveryRequired: boolean;
  readonly details?: string;
  readonly operationStage?: string;
  readonly operationStatus?: string;
  readonly savedStash?: string;
  readonly blockedBy?: 'tracked' | 'untracked' | 'both';
  readonly affectedFiles?: string[];
  readonly affectedFileCount?: number;
  override readonly cause?: unknown;

  constructor(input: { status: number; error?: string | null; message: string; recoveryRequired?: boolean; cause?: unknown; retryAfterMs?: number; details?: string; operationStage?: string; operationStatus?: string; savedStash?: string; blockedBy?: 'tracked' | 'untracked' | 'both'; affectedFiles?: string[]; affectedFileCount?: number }) {
    super(input.message);
    this.name = 'AstraGitApiError';
    this.status = input.status;
    this.error = input.error ?? null;
    this.recoveryRequired = input.recoveryRequired ?? false;
    if (input.details !== undefined) this.details = input.details;
    if (input.operationStage !== undefined) this.operationStage = input.operationStage;
    if (input.operationStatus !== undefined) this.operationStatus = input.operationStatus;
    if (input.savedStash !== undefined) this.savedStash = input.savedStash;
    if (input.blockedBy !== undefined) this.blockedBy = input.blockedBy;
    if (input.affectedFiles !== undefined) this.affectedFiles = input.affectedFiles;
    if (input.affectedFileCount !== undefined) this.affectedFileCount = input.affectedFileCount;
    if (input.cause !== undefined) this.cause = input.cause;
    if (input.retryAfterMs !== undefined) this.retryAfterMs = input.retryAfterMs;
  }
}

const localApiReadTimeoutMs = 30_000;
const localApiMutationTimeoutMs = 150_000;
const hostJsonDecoder = new TextDecoder();

function asResponse(reply: Response | LocalApiHostReply): Response {
  if ('ok' in reply) return reply;
  return new Response(reply.data?.length ? new Uint8Array(reply.data) : null, {
    status: reply.status,
    headers: reply.retryAfter ? { 'retry-after': reply.retryAfter } : undefined,
  });
}

export function isLikelyLocalServerConnectionError(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  if (error instanceof AstraGitApiError) return error.status === 0 || error.status === 502 || error.status === 503 || error.status === 504;
  return false;
}

export function createLocalApiTransport(options: { getConnection(): LocalApiConnection; refreshConnection?: () => Promise<LocalApiConnection>; onPerformanceSpan?: (span: AstraGitClientPerformanceSpan) => void }): LocalApiTransport {
  const request = async <T>(path: string, init?: RequestInit, requestOptions?: { readOnly?: boolean }): Promise<T> => {
    const method = (init?.method ?? 'GET').toUpperCase();
    if (requestOptions?.readOnly && (method !== 'POST' || path !== '/api/projects/scan' && !/^\/api\/projects\/[^/]+\/git\/code-review\/scope$/u.test(path) && !/^\/api\/projects\/[^/]+\/git\/workbench\/repositories\/[^/]+\/(?:stop-tracking-preview|interactive-rebase-preview|patch-preview|patch-export|archive-preview|replay-preview|replay-series-preview|mailbox-preview|branch-switch-preview|submodule-preview|external-tool-preview|lfs-preview|flow-preview|stage-preview|line-diff)$/u.test(path))) throw new Error('Invalid read-only API route.');
    const reading = requestOptions?.readOnly === true || method === 'GET' || method === 'HEAD';
    const traceId = createClientTraceId(path);
    try {
      return await requestOnce<T>(options.getConnection(), path, init, traceId, 1, options.onPerformanceSpan, reading);
    } catch (error) {
      const replayable = reading || new Headers(init?.headers).has('idempotency-key');
      if (!replayable || !isLikelyLocalServerConnectionError(error) || !options.refreshConnection) throw error;
      const refreshed = await options.refreshConnection();
      return await requestOnce<T>(refreshed, path, init, traceId, 2, options.onPerformanceSpan, reading);
    }
  };

  const requestStream = async <T>(path: string, init: RequestInit, onEvent: (event: T) => void, streamOptions?: { timeoutMs?: number }): Promise<void> => {
    const connection = options.getConnection();
    const headers = new Headers(init.headers);
    headers.set('authorization', `Bearer ${connection.apiToken}`);
    headers.set('x-astragit-api-token', connection.apiToken);
    headers.set('content-type', 'application/json');
    const timeoutMs = streamOptions?.timeoutMs ?? 120_000;
    const signal = timeoutMs === 0 ? init.signal : init.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(timeoutMs)]) : AbortSignal.timeout(timeoutMs);
    const response = asResponse(await (connection.requestViaHost?.(path, { ...init, headers, signal }) ?? fetch(`${connection.baseUrl}${path}`, { ...init, headers, signal })));
    if (!response.ok) throw await responseError(response, path);
    if (!response.body) throw new Error('生成响应为空。');
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let pending = '';
    try {
      while (true) {
        const { value, done } = await reader.read();
        pending += decoder.decode(value, { stream: !done });
        if (pending.length > 1_000_000 && !path.endsWith('/code-review')) throw new Error('生成响应过大。');
        let end: number;
        while ((end = pending.indexOf('\n')) >= 0) {
          const line = pending.slice(0, end);
          pending = pending.slice(end + 1);
          if (line.trim()) onEvent(JSON.parse(line) as T);
        }
        if (done) break;
      }
      if (pending.trim()) onEvent(JSON.parse(pending) as T);
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
  };

  return { protocol: 'astragit-local-api-v1', request, requestStream };
}

export function jsonRequest(method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', body: unknown): RequestInit {
  return { method, body: JSON.stringify(body) };
}

async function requestOnce<T>(connection: LocalApiConnection, path: string, init: RequestInit | undefined, traceId: string, attempt: number, observer?: (span: AstraGitClientPerformanceSpan) => void, reading = false): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set('authorization', `Bearer ${connection.apiToken}`);
  headers.set('x-astragit-api-token', connection.apiToken);
  if (init?.body) headers.set('content-type', 'application/json');
  const startedAt = performance.now();
  let status: number | null = null;
  try {
    const rebase = (init?.method ?? 'GET').toUpperCase() === 'POST' && /^\/api\/projects\/[^/]+\/git\/workbench\/repositories\/[^/]+\/(?:interactive-rebase|lfs)$/u.test(path);
    const externalTool = (init?.method ?? 'GET').toUpperCase() === 'POST' && /^\/api\/projects\/[^/]+\/git\/workbench\/repositories\/[^/]+\/external-tool$/u.test(path);
    const timeoutMs = reading ? localApiReadTimeoutMs : externalTool ? 4 * 60 * 60_000 : rebase ? 30 * 60_000 : localApiMutationTimeoutMs;
    const result = await runWithReadTimeout({ ...init, headers }, path, timeoutMs, async (timedInit) => {
      const reply = await (connection.requestViaHost?.(path, timedInit) ?? fetch(`${connection.baseUrl}${path}`, timedInit));
      status = reply.status;
      // The host already delivered complete bytes. Avoid copying large patches
      // into a Response and reading its stream back just to parse JSON.
      if (!('ok' in reply) && status >= 200 && status < 300) {
        if (status === 204 || !reply.data?.length) return undefined as T;
        return JSON.parse(hostJsonDecoder.decode(reply.data)) as T;
      }
      const response = asResponse(reply);
      if (!response.ok) throw await responseError(response, path);
      if (response.status === 204 || response.headers.get('content-length') === '0') return undefined as T;
      return (await response.json()) as T;
    }, reading);
    observer?.({
      traceId,
      attempt,
      operation: `${init?.method ?? 'GET'} ${path}`,
      statusCode: status,
      success: true,
      durationMs: performance.now() - startedAt,
      responseWaitMs: null,
      responseParseMs: null,
      responseBytes: null,
    });
    return result;
  } catch (error) {
    observer?.({
      traceId,
      attempt,
      operation: `${init?.method ?? 'GET'} ${path}`,
      statusCode: status,
      success: false,
      durationMs: performance.now() - startedAt,
      responseWaitMs: null,
      responseParseMs: null,
      responseBytes: null,
    });
    throw error;
  }
}

async function runWithReadTimeout<T>(init: RequestInit, path: string, timeoutMs: number, run: (init: RequestInit) => Promise<T>, reading: boolean): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const signal = init.signal ? AbortSignal.any([init.signal, controller.signal]) : controller.signal;
    return await run({ ...init, signal });
  } catch (error) {
    if (controller.signal.aborted && !(init.signal && init.signal.aborted)) {
      throw new AstraGitApiError({ status: 0, message: path.endsWith('/code-review') ? '代码评审超时，请重试或更换模型。' : reading ? `本机 API 读取超时：${path}` : `本机 API 操作请求超时，尚无法确认执行结果：${path}`, error: reading ? 'ASTRAGIT_LOCAL_API_READ_TIMEOUT' : 'ASTRAGIT_LOCAL_API_MUTATION_OUTCOME_UNKNOWN' });
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function responseError(response: Response, path: string): Promise<AstraGitApiError> {
  let payload: Record<string, unknown> | null = null;
  try {
    const value: unknown = await response.json();
    payload = value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
  } catch {
    payload = null;
  }
  const retryAfter = response.headers.get('retry-after');
  return new AstraGitApiError({
    status: response.status,
    error: typeof payload?.error === 'string' ? payload.error : null,
    message: typeof payload?.message === 'string' ? payload.message : `本机 API 请求失败：${path}`,
    recoveryRequired: payload?.recoveryRequired === true,
    ...(typeof payload?.details === 'string' ? { details: payload.details } : {}),
    ...(typeof payload?.operationStage === 'string' ? { operationStage: payload.operationStage } : {}),
    ...(typeof payload?.operationStatus === 'string' ? { operationStatus: payload.operationStatus } : {}),
    ...(typeof payload?.savedStash === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u.test(payload.savedStash) ? { savedStash: payload.savedStash } : {}),
    ...(['tracked', 'untracked', 'both'].includes(String(payload?.blockedBy)) ? { blockedBy: payload!.blockedBy as 'tracked' | 'untracked' | 'both' } : {}),
    ...(Array.isArray(payload?.affectedFiles) ? { affectedFiles: payload.affectedFiles.filter((path): path is string => typeof path === 'string').slice(0, 200).map(path => path.slice(0, 4096)) } : {}),
    ...(typeof payload?.affectedFileCount === 'number' && Number.isSafeInteger(payload.affectedFileCount) && payload.affectedFileCount >= 0 ? { affectedFileCount: payload.affectedFileCount } : {}),
    ...(payload?.cause && typeof payload.cause === 'object' ? { cause: payload.cause } : {}),
    ...(retryAfter ? { retryAfterMs: Number(retryAfter) * 1000 } : {}),
  });
}

function createClientTraceId(path: string): string {
  return `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}_${path.replace(/[^\w]+/g, '').slice(-24)}`;
}
