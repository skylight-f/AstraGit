import { repositoryColor } from './repositoryColor.js';
import { formatGitDivergence } from './gitDivergence.js';
import { CaretRightIcon as CaretRight } from '@phosphor-icons/react/dist/csr/CaretRight';
import { FolderIcon as Folder } from '@phosphor-icons/react/dist/csr/Folder';
import type { ProjectGitRepositoryWorkbenchItem } from '../../../api/apiClient.js';
import type { GitContextEvent, GitContextTarget } from '../workbench/gitWorkbenchTypes.js';
import type { SubmoduleRegistration } from './submoduleNavigation.js';

// 子模块按仓库相对路径组织，目录节点只负责展开，不改变仓库选择。
export function RepositoryNavigationTree(props: {
  repositories: ProjectGitRepositoryWorkbenchItem[];
  submodules?: ReadonlyMap<string, SubmoduleRegistration>;
  zh: boolean;
  selectedId?: string;
  onSelect: (id: string) => void;
  onOpenMenu: (event: GitContextEvent, target: GitContextTarget, position: { x: number; y: number }, anchor: HTMLElement) => void;
}) {
  type Node = { name: string; path: string; children: Map<string, Node>; repository?: ProjectGitRepositoryWorkbenchItem; submodule?: SubmoduleRegistration };
  const root: Node = { name: '', path: '', children: new Map() };
  function findNode(parts: string[]) {
    let node = root;
    for (const name of parts) {
      if (!node.children.has(name)) node.children.set(name, { name, path: `${node.path}/${name}`, children: new Map() });
      node = node.children.get(name)!;
    }
    return node;
  }
  for (const repository of props.repositories) {
    const parts = repository.relativePath === '.' ? [repository.name] : repository.relativePath.split('/').filter(Boolean);
    findNode(parts).repository = repository;
  }
  for (const [path, registration] of props.submodules ?? []) {
    findNode(path.split('/').filter(Boolean)).submodule = registration;
  }
  const render = (node: Node): React.ReactNode => {
    const { repository, submodule } = node;
    const snapshot = repository?.snapshot;
    const trackingStatus = !snapshot
      ? submodule?.initialized ? (props.zh ? '未载入' : 'Not loaded') : (props.zh ? '未初始化' : 'Not initialized')
      : snapshot.detached
        ? props.zh
          ? '分离 HEAD'
          : 'Detached HEAD'
        : !snapshot.upstream
          ? props.zh
            ? '未跟踪'
            : 'No upstream'
          : null;
    const divergence = snapshot?.upstream && !snapshot.detached ? formatGitDivergence(snapshot, props.zh) : null;
    const badge = divergence?.text ?? trackingStatus;
    const trackingLabel = divergence?.label ?? trackingStatus;
    const title = repository && snapshot
      ? `${repository.name} · ${repository.relativePath}\n${snapshot.branch} → ${snapshot.upstream ?? (props.zh ? '未设置远程跟踪分支' : 'No upstream')}`
      : node.path.slice(1);
    const target: GitContextTarget | null = submodule
      ? { kind: 'submodule', repositoryId: submodule.repositoryId, ref: submodule.path }
      : repository ? { kind: 'repository', repositoryId: repository.id, ref: repository.name } : null;
    const openMenu = (event: React.MouseEvent<HTMLButtonElement> | React.KeyboardEvent<HTMLButtonElement>) => {
      if (!target) return;
      const anchor = event.currentTarget;
      const rect = anchor.getBoundingClientRect();
      props.onOpenMenu(event, target, { x: rect.left, y: rect.bottom }, anchor);
    };
    const row =
      target ? (
        <button
          data-git-context={JSON.stringify(target)}
          type="button"
          className="project-git-navigation-repository"
          aria-current={repository && props.selectedId === repository.id ? 'true' : undefined}
          aria-haspopup={repository ? undefined : 'menu'}
          onClick={event => { if (repository) props.onSelect(repository.id); else openMenu(event); }}
          onKeyDown={event => { if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) openMenu(event); }}
          title={trackingLabel ? `${title}\n${trackingLabel}` : title}
        >
          <span className="project-git-navigation-repository-color" style={{ backgroundColor: repository ? repositoryColor(repository.id) : 'var(--base-product-muted)' }} aria-hidden="true" />
          <span className="project-git-navigation-repository-label">
            <strong>{node.name}</strong>
            {snapshot ? <small title={snapshot.detached ? snapshot.headSha : snapshot.branch}>{snapshot.detached ? snapshot.headSha.slice(0, 7) : snapshot.branch}</small> : null}
          </span>
          {badge ? (
            <span className={divergence ? 'git-tracking-badge is-diverged' : 'git-tracking-badge'} aria-label={divergence?.label}>
              {badge}
            </span>
          ) : null}
        </button>
      ) : null;
    if (!node.children.size) return <div key={node.path}>{row}</div>;
    return (
      <details key={node.path} className="git-repository-directory" open>
        <summary>
          <CaretRight aria-hidden="true" />
          <Folder aria-hidden="true" />
          <span>{node.name}</span>
        </summary>
        <div className="git-repository-directory-children">
          {row}
          {[...node.children.values()].sort((a, b) => a.name.localeCompare(b.name)).map(render)}
        </div>
      </details>
    );
  };
  return <>{[...root.children.values()].sort((a, b) => a.name.localeCompare(b.name)).map(render)}</>;
}
