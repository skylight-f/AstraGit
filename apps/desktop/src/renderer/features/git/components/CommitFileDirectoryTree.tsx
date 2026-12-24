import { GitFileStatusIcon, GitFileTypeIcon, gitFileStatusLabel } from './GitFileStatusIcon.js';
import { DotsThreeIcon as DotsThree } from '@phosphor-icons/react/dist/csr/DotsThree';
import { GitContextMenu } from './GitContextMenu.js';
import { useMemo, useState, type MouseEvent as ReactMouseEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { CaretRightIcon as CaretRight } from '@phosphor-icons/react/dist/csr/CaretRight';
import { FolderIcon as Folder } from '@phosphor-icons/react/dist/csr/Folder';
import type { ProjectGitCommitDetail } from '../../../api/apiClient.js';
import { reportApplicationError } from '../../../ui/ApplicationErrorDialog.js';
import { SelectableRow } from '../../../ui/SelectableRow.js';

interface CommitFileTreeNode {
  name: string;
  path: string;
  children: Map<string, CommitFileTreeNode>;
  stats?: ProjectGitCommitDetail['files'][number];
  diff?: ProjectGitCommitDetail['diff']['fileDiffs'][number];
}

export function CommitFileDirectoryTree(props: { zh: boolean; files: ProjectGitCommitDetail['files']; fileDiffs: ProjectGitCommitDetail['diff']['fileDiffs']; selectedPath: string; onSelect: (path: string) => void; onOpen: (path: string) => void; onHistory?: (path: string, view: 'history' | 'blame') => void; onExport?: (path: string) => void; onExternal?: (path: string) => void }) {
  const [menu, setMenu] = useState<{ path: string; x: number; y: number; open: (path: string, view: 'history' | 'blame') => void; export?: () => void; external?: () => void } | null>(null);
  const tree = useMemo(() => buildCommitFileTree(props.files, props.fileDiffs), [props.files, props.fileDiffs]);
  return (
    <div className="project-git-commit-file-tree">
      {menu ? <GitContextMenu {...menu} title={menu.path} onClose={() => setMenu(null)} onError={reason => reportApplicationError(reason, { language: props.zh ? 'zh-CN' : 'en' })} items={[...(menu.external ? [{ label: props.zh ? '使用外部工具比较…' : 'Compare with external tool…', run: menu.external }] : []), { label: props.zh ? '文件历史…' : 'File history…', run: () => menu.open(menu.path, 'history') }, { label: props.zh ? '代码归属…' : 'Blame…', run: () => menu.open(menu.path, 'blame') }, ...(menu.export ? [{ label: props.zh ? '导出此文件补丁…' : 'Export file as patch…', run: menu.export }] : [])]} /> : null}
      {Array.from(tree.children).map(([key, node]) => (
        <CommitFileTreeEntry key={key} node={node} depth={0} {...props} onMenu={(path, event) => { event.preventDefault(); event.stopPropagation(); if (!props.onHistory) return; const box = event.currentTarget.getBoundingClientRect(); setMenu({ path, open: props.onHistory, external: props.onExternal ? () => props.onExternal!(path) : undefined, export: props.onExport ? () => props.onExport!(path) : undefined, x: 'clientX' in event ? event.clientX : box.left, y: 'clientY' in event ? event.clientY : box.bottom }); }} />
      ))}
    </div>
  );
}

function CommitFileTreeEntry(props: Parameters<typeof CommitFileDirectoryTree>[0] & { node: CommitFileTreeNode; depth: number; onMenu: (path: string, event: ReactMouseEvent | ReactKeyboardEvent) => void }) {
  if (!props.node.stats) {
    return (
      <details className="project-git-commit-file-folder" open>
        <summary style={{ paddingLeft: `${props.depth * 12 + 5}px` }}>
          <CaretRight aria-hidden="true" />
          <Folder weight="duotone" aria-hidden="true" />
          <span>{props.node.name}</span>
        </summary>
        {Array.from(props.node.children).map(([key, child]) => (
          <CommitFileTreeEntry key={key} {...props} node={child} depth={props.depth + 1} />
        ))}
      </details>
    );
  }
  const { stats, diff, name, path } = props.node;
  const category = diff?.changeType ?? 'other';
  const selected = path === props.selectedPath;
  const displayPath = stats.originalPath ? `${stats.originalPath} → ${path}` : path;
  const fileKind = diff?.isSubmodule ? (props.zh ? '子模块' : 'Submodule') : diff?.isBinary ? (props.zh ? '二进制' : 'Binary') : null;
  return (
    <SelectableRow
      className="git-commit-file-row"
      selected={selected}
      onContextMenu={props.onHistory ? event => props.onMenu(path, event) : undefined}
    >
      <button
        type="button"
        onKeyDown={event => { if (props.onHistory && (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))) props.onMenu(path, event); }}
        aria-pressed={selected}
        title={`${displayPath} · ${gitFileStatusLabel(category, props.zh)}`}
        style={{ paddingLeft: `${props.depth * 12 + 7}px` }}
        onClick={() => props.onSelect(path)}
        onDoubleClick={() => props.onOpen(path)}
      >
        <GitFileTypeIcon path={path} />
        <span className="git-commit-file-name" data-deleted={category === 'deleted' || undefined}>{name}</span>
        <span className="git-commit-file-counts">
          {fileKind && <small className="git-commit-file-kind">{fileKind}</small>}
          {stats.additions > 0 && <span className="is-addition">+{stats.additions}</span>}
          {stats.deletions > 0 && <span className="is-deletion">−{stats.deletions}</span>}
        </span>
      </button>
      <GitFileStatusIcon category={category} zh={props.zh} />
      {props.onHistory ? <button type="button" className="git-commit-file-menu" aria-label={`${props.zh ? '文件操作' : 'File actions'} · ${path}`} aria-haspopup="menu" onClick={event => props.onMenu(path, event)}><DotsThree aria-hidden="true" /></button> : null}
    </SelectableRow>
  );
}

function buildCommitFileTree(files: ProjectGitCommitDetail['files'], fileDiffs: ProjectGitCommitDetail['diff']['fileDiffs']): CommitFileTreeNode {
  const root: CommitFileTreeNode = { name: '', path: '', children: new Map() };
  const diffByPath = new Map(fileDiffs.map(diff => [diff.changeType === 'deleted' ? diff.oldPath : diff.newPath, diff]));
  for (const file of [...files].sort((left, right) => left.path.localeCompare(right.path))) {
    let current = root;
    const parts = file.path.split('/').filter(Boolean);
    parts.forEach((part, index) => {
      const isFile = index === parts.length - 1;
      // Across commits, a path can appear both as a file and as a directory.
      const key = isFile ? part : `${part}/`;
      const next: CommitFileTreeNode = current.children.get(key) ?? { name: part, path: parts.slice(0, index + 1).join('/'), children: new Map() };
      if (isFile) {
        next.stats = file;
        next.diff = diffByPath.get(file.path);
      }
      current.children.set(key, next);
      current = next;
    });
  }
  return root;
}
