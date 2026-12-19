import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { GitHistoryTable } from '../../desktop/src/renderer/features/git/history/GitHistoryTable.js';
import { formatCommitHistoryTime } from '../../desktop/src/renderer/features/git/history/gitHistoryTime.js';
import { connect, type Commit, type Detail, type Patch, type Repository } from './bridge.js';
import './plugin.css';

type Client = { read: ReturnType<typeof connect>; zh: boolean };

function Workbench({ read, zh }: Client) {
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [active, select] = useState('');
  const [revision, refresh] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let current = true;
    setLoading(true);
    setError('');
    read('git.status', {}).then(items => {
      if (!current) return;
      setRepositories(items);
      select(id => items.some(item => item.id === id) ? id : items.find(item => item.selected)?.id ?? items[0]?.id ?? '');
    }).catch(reason => { if (current) setError(reason.message); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [read, revision]);
  return <div className="git-plugin">
    <aside>
      <header>{zh ? '仓库' : 'Repositories'}<button disabled={loading} onClick={() => refresh(value => value + 1)}>{zh ? '刷新' : 'Refresh'}</button></header>
      {repositories.map(repo => <button className="repo" key={repo.id} aria-pressed={repo.id === active} onClick={() => select(repo.id)}>
        <b>{repo.name}</b><small>{repo.branch || 'HEAD'}</small>
      </button>)}
    </aside>
    {loading ? <p role="status">{zh ? '正在读取仓库…' : 'Loading repositories…'}</p>
      : error ? <p role="alert">{error}</p>
      : active ? <History key={active} repositoryId={active} read={read} zh={zh} />
      : <p>{zh ? '当前项目没有可用仓库' : 'No repositories available'}</p>}
  </div>;
}

function History({ read, zh, repositoryId }: Client & { repositoryId: string }) {
  const scroll = useRef<HTMLDivElement>(null);
  const [commits, setCommits] = useState<Commit[]>([]);
  const [offset, setOffset] = useState(0);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hash, select] = useState('');
  useEffect(() => {
    let current = true;
    setLoading(true);
    read('git.history', { repositoryId, offset }).then(page => {
      if (!current) return;
      setCommits(before => [...before.slice(0, offset), ...page.commits]);
      setMore(page.hasMore && page.commits.length > 0);
      if (!offset) {
        // 仅恢复当前仓库返回的提交，分支变化后回到最新记录。
        select(page.commits.find(item => item.hash === page.selectedHash)?.hash ?? page.commits[0]?.hash ?? '');
      }
    }).catch(reason => { if (current) setError(reason.message); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [read, repositoryId, offset]);

  useEffect(() => {
    if (hash) scroll.current?.querySelector('.commit[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [hash]);
  return <div className="history">
    <header>{zh ? '提交历史' : 'Commit history'}<small>{zh ? '只读' : 'Read only'}</small></header>
    <GitHistoryTable scrollRef={scroll} zh={zh} pinned={null}>
      {commits.map(item => <button className="commit" key={item.hash} aria-pressed={hash === item.hash} onClick={() => select(item.hash)}>
        <span title={item.refs.join(', ')}>{item.refs[0]?.replace(/^refs\/(heads|remotes|tags)\//, '') || '•'}</span>
        <span title={item.subject}>{item.subject}</span>
        <code>{item.shortHash}</code><span>{item.author}</span>
        <time title={item.authoredAt}>{formatCommitHistoryTime(item.authoredAt, zh)}</time>
      </button>)}
      {error ? <p role="alert">{error}</p> : loading ? <p role="status">{zh ? '正在加载…' : 'Loading…'}</p>
        : more ? <button onClick={() => setOffset(commits.length)}>{zh ? '加载更多提交' : 'Load more commits'}</button>
        : !commits.length && <p>{zh ? '暂无提交' : 'No commits'}</p>}
    </GitHistoryTable>
    {hash && <Inspector key={hash} read={read} zh={zh} repositoryId={repositoryId} hash={hash} />}
  </div>;
}

function Inspector({ read, zh, repositoryId, hash }: Client & { repositoryId: string; hash: string }) {
  const [detail, setDetail] = useState<Detail>();
  const [path, select] = useState('');
  const [patch, setPatch] = useState<Patch>();
  const [error, setError] = useState('');
  useEffect(() => {
    let current = true;
    read('git.commitDetail', { repositoryId, hash }).then(value => {
      if (!current) return;
      setDetail(value);
      select(value.files.find(file => file.path === value.selectedPath)?.path ?? value.files[0]?.path ?? '');
    }).catch(reason => { if (current) setError(reason.message); });
    return () => { current = false; };
  }, [read, repositoryId, hash]);
  useEffect(() => {
    if (!path) return;
    let current = true;
    setPatch(undefined);
    setError('');
    read('git.diff', { repositoryId, hash, path }).then(value => { if (current) setPatch(value); })
      .catch(reason => { if (current) setError(reason.message); });
    return () => { current = false; };
  }, [read, repositoryId, hash, path]);
  return <>
    <section className="files">
      <header>{zh ? '变更文件' : 'Changed files'}<code>{hash.slice(0, 8)}</code></header>
      {detail?.files.map(file => <button key={file.path} title={file.path} aria-pressed={path === file.path} onClick={() => select(file.path)}>
        <span>{file.path.split('/').pop()}</span><small>+{file.additions} −{file.deletions}</small>
      </button>)}
    </section>
    <section className="preview">
      <header title={path}><span>{path || (zh ? '差异预览' : 'Diff preview')}</span></header>
      {error ? <p role="alert">{error}</p> : !detail || (path && !patch) ? <p role="status">{zh ? '加载中…' : 'Loading…'}</p>
        : !patch?.lines.length ? <p>{zh ? '没有可预览的文本差异' : 'No text diff available'}</p>
        : <pre>{patch.lines.map((line, i) => <div key={i} className={line.type}><i>{line.old}</i><i>{line.next}</i>{line.text}</div>)}</pre>}
      {patch?.truncated && <p>{zh ? '文件较大，仅显示部分差异。' : 'Showing a partial diff for this large file.'}</p>}
    </section>
  </>;
}

function initialize(event: MessageEvent) {
  if (event.source !== window.parent || event.data?.type !== 'astra.git.init' || event.data.version !== 1 || !event.ports[0]) return;
  window.removeEventListener('message', initialize);
  const zh = event.data.language === 'zh-CN';
  document.documentElement.lang = zh ? 'zh-CN' : 'en';
  document.documentElement.style.colorScheme = event.data.dark ? 'dark' : 'light';
  const read = connect(event.ports[0], zh);
  event.ports[0].postMessage({ type: 'ready', nonce: event.data.nonce });
  createRoot(document.getElementById('root')!).render(<Workbench read={read} zh={zh} />);
}
window.addEventListener('message', initialize);
