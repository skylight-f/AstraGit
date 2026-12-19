export interface Repository {
  id: string;
  name: string;
  branch: string;
  selected?: boolean;
}

export interface Commit {
  hash: string;
  shortHash: string;
  subject: string;
  author: string;
  authoredAt: string;
  refs: string[];
}

export interface Detail {
  selectedPath?: string;
  files: { path: string; additions: number; deletions: number }[];
}

export interface Patch {
  lines: { type: string; text: string; old: number | null; next: number | null }[];
  truncated: boolean;
}

interface Queries {
  'git.status': [object, Repository[]];
  'git.history': [{ repositoryId: string; offset: number }, { commits: Commit[]; hasMore: boolean; selectedHash?: string }];
  'git.commitDetail': [{ repositoryId: string; hash: string }, Detail];
  'git.diff': [{ repositoryId: string; hash: string; path: string }, Patch];
}

/** 每次挂载只接受宿主发放的专属端口。项目身份由宿主确定。 */
export function connect(port: MessagePort, zh: boolean) {
  let sequence = 0;
  const pending = new Map<number, (message: { result?: unknown; error?: string }) => void>();
  port.onmessage = ({ data }) => pending.get(data.id)?.(data);
  window.addEventListener('pagehide', () => {
    port.close();
    for (const finish of pending.values()) finish({ error: 'closed' });
  }, { once: true });
  return function read<K extends keyof Queries>(method: K, params: Queries[K][0]): Promise<Queries[K][1]> {
    const id = ++sequence;
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => pending.get(id)?.({ error: 'timeout' }), 30000);
      pending.set(id, ({ result, error }) => {
        pending.delete(id);
        window.clearTimeout(timer);
        if (error) reject(new Error(zh ? '读取失败，请刷新后重试。' : 'Could not load Git data. Refresh to retry.'));
        else resolve(result as Queries[K][1]);
      });
      port.postMessage({ id, method, ...params });
    });
  };
}
