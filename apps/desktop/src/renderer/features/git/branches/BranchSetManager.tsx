import { useId, useState } from 'react';
import { CaretRightIcon } from '@phosphor-icons/react/dist/csr/CaretRight';
import { PushPinIcon } from '@phosphor-icons/react/dist/csr/PushPin';
import { Button } from '../../../ui/Button.js';
import { SearchInput } from '../../../ui/FormControls.js';
import { GitOperationDialog, GitOperationDialogHeader } from '../components/GitOperationDialog.js';
import type { BranchSetMenuState } from './BranchSetControls.js';
import { BranchSetStash, type SwitchRuntime } from './BranchSetSwitch.js';
import { resumeBranchSwitch, switchToSet } from './branchSetPlan.js';
import { currentRef, deleteBranchSet, displayRef, filterBranchSets, type BranchSetMatch, type BranchSetState, type TargetMatch } from './branchSets.js';

const statuses: Record<TargetMatch['status'], [string, string]> = {
  matched: ['已匹配', 'Matched'],
  different: ['分支或提交不同', 'Different branch or commit'],
  'missing-repository': ['找不到仓库', 'Repository missing'],
  'no-head': ['尚无提交', 'No commits'],
  'missing-branch': ['本地分支不存在', 'Local branch missing'],
  'missing-parent': ['缺少父仓或子模块引用', 'Parent or gitlink missing'],
  'parent-changed': ['需按父仓目标重新预检', 'Check against the parent target'],
  'staged-module': ['已暂存子模块引用', 'Staged gitlink'],
  occupied: ['其他工作树已签出', 'In use by another worktree'],
};

function Comparison({ item, zh }: { item: BranchSetMatch; zh: boolean }) {
  return <table className="git-set-table git-set-comparison" aria-label={item.set.name}>
    <thead><tr>
      <th>{zh ? '仓库' : 'Repository'}</th><th>{zh ? '当前分支' : 'Current branch'}</th>
      <th>{zh ? '组合目标' : 'Set target'}</th><th>{zh ? '状态' : 'Status'}</th>
    </tr></thead>
    <tbody>{item.rows.map(({ repository, target, status }) => {
      const current = repository?.snapshot.headSha ? currentRef(repository) : null;
      const tone = status === 'matched' ? 'success' : status === 'different' || status === 'parent-changed' ? 'warning' : 'error';
      return <tr key={target.path}>
        <td>{repository?.name ?? target.path}{repository && target.path !== '.' && <small>{target.path}</small>}</td>
        <td>{current ? <code title={current.kind === 'commit' ? current.sha : current.name}>{displayRef(current, zh)}</code> : '—'}</td>
        <td><code title={target.ref.kind === 'commit' ? target.ref.sha : displayRef(target.ref, zh)}>{displayRef(target.ref, zh)}</code></td>
        <td data-tone={tone}>{statuses[status][zh ? 0 : 1]}</td>
      </tr>;
    })}</tbody>
  </table>;
}

export function BranchSetManager({ runtime, menu, focusId, stashes, onSave, error, onClose }: {
  runtime: SwitchRuntime; menu: BranchSetMenuState; focusId?: string; stashes?: boolean;
  onSave: (state: BranchSetState) => boolean; error: string; onClose: () => void;
}) {
  const { state, matches, current, zh, open } = menu;
  const [expanded, setExpanded] = useState(focusId ?? (!stashes ? current?.set.id ?? (matches.length === 1 ? matches[0]?.set.id : undefined) : undefined));
  const [confirm, setConfirm] = useState<string>();
  const [discard, setDiscard] = useState(false);
  const [query, setQuery] = useState('');
  const id = useId();
  const visible = filterBranchSets(matches, query);
  if (focusId) visible.sort((a, b) => Number(b.set.id === focusId) - Number(a.set.id === focusId));
  const resume = resumeBranchSwitch(state);
  const title = zh ? '管理分支组合' : 'Manage branch sets';
  const search = zh ? '搜索组合、仓库或目标分支' : 'Search sets, repositories or targets';
  return <GitOperationDialog role="dialog" className="git-set-dialog" aria-label={title} onDismiss={onClose}>
    <GitOperationDialogHeader title={title} zh={zh} onClose={onClose}
      detail={zh ? '组合只保存在本机当前项目中。展开组合可对照各仓库的当前分支。' : 'Sets are local to this project. Expand a set to compare current branches.'} />
    <main>
      {error && <p role="alert">{error}</p>}
      {resume && <div className="git-set-resume">
        <div><strong>{zh ? '未完成的切换' : 'Switch incomplete'} · {resume.name}</strong>
          <small>{discard ? (zh ? '只清除进度，保留分支、返回记录和贮藏。' : 'Clearing progress keeps branches, the return point and stashes.')
            : (zh ? '继续前会重新预检所有仓库。' : 'All repositories will be checked again before resuming.')}</small>
        </div>
        {discard ? <>
          <Button size="compact" onClick={() => setDiscard(false)}>{zh ? '取消' : 'Cancel'}</Button>
          <Button size="compact" variant="danger" onClick={() => { if (onSave({ ...state, incomplete: undefined })) setDiscard(false); }}>{zh ? '清除进度' : 'Clear progress'}</Button>
        </> : <>
          <Button size="compact" variant="ghost" onClick={() => setDiscard(true)}>{zh ? '清除进度…' : 'Clear progress…'}</Button>
          <Button size="compact" onClick={() => open({ type: 'switch', request: resume })}>{zh ? '继续切换…' : 'Resume switch…'}</Button>
        </>}
      </div>}
      {state.stashes.length > 0 && <details className="git-set-saved-changes" open={stashes}>
        <summary>{zh ? '未恢复的修改' : 'Saved changes'} ({state.stashes.length})</summary>
        <div className="git-set-restore">
          <small>{zh ? '恢复前会检查原分支和本地修改。取消提醒或恢复后，原贮藏仍保留在仓库中。' : 'Review the original branch and local changes before restoring. Restoring or dismissing keeps the stash.'}</small>
          {state.stashes.map(stash => <BranchSetStash key={stash.path + ':' + stash.hash} stash={stash} runtime={runtime} busy={runtime.locked}
            onReview={() => open({ type: 'switch', request: { targets: [{ path: stash.path, ref: stash.ref }], name: displayRef(stash.ref, zh), restoreHash: stash.hash } })}
            onDismiss={() => onSave({ ...state, stashes: state.stashes.filter(item => item !== stash) })} />)}
        </div>
      </details>}
      {!!matches.length && <SearchInput density="compact" aria-label={search} placeholder={search} value={query} onChange={event => { setQuery(event.currentTarget.value); setConfirm(undefined); }} />}
      {!matches.length && <p>{zh ? '保存各仓库的当前分支，之后可以一起切换。' : 'Save the current branches to switch them together.'}</p>}
      {!!matches.length && !visible.length && <p role="status">{zh ? '没有匹配的组合。' : 'No matching sets.'}</p>}
      {visible.map((item, index) => {
        const { set } = item;
        const isOpen = expanded === set.id;
        const active = current?.set.id === set.id;
        const panel = id + '-' + index;
        const count = item.matched + '/' + set.targets.length;
        const canUpdate = item.rows.some(row => row.status !== 'matched' && row.repository?.snapshot.headSha && row.target.ref.kind !== 'parent');
        return <section className="git-set-entry" key={set.id}>
          <button type="button" className="git-set-entry-heading" aria-expanded={isOpen} aria-controls={panel}
            onClick={() => { setConfirm(undefined); setExpanded(isOpen ? undefined : set.id); }}>
            <CaretRightIcon aria-hidden="true" />
            {set.pinned && <PushPinIcon aria-label={zh ? '已置顶' : 'Pinned'} />}
            <strong title={set.name}>{set.name}</strong>
            {active && <small>{zh ? '当前' : 'Current'}</small>}
            <small data-tone={item.missing ? 'error' : item.full ? 'success' : 'warning'}>{item.missing
              ? (zh ? `${item.missing} 项不可用` : `${item.missing} unavailable`) : (zh ? '匹配 ' : 'Matched ') + count}</small>
          </button>
          <div id={panel} hidden={!isOpen}>
            {isOpen && <>
              <Comparison item={item} zh={zh} />
              <div className="git-set-entry-buttons">
                {confirm === set.id ? <>
                  <span>{zh ? '删除此组合？分支和贮藏都会保留。' : 'Delete this set? Branches and stashes will be kept.'}</span>
                  <Button size="compact" onClick={() => setConfirm(undefined)}>{zh ? '取消' : 'Cancel'}</Button>
                  <Button size="compact" variant="danger" onClick={() => { if (onSave(deleteBranchSet(state, set.id))) setConfirm(undefined); }}>{zh ? '删除组合' : 'Delete set'}</Button>
                </> : <>
                  <Button size="compact" variant="ghost" onClick={() => onSave({ ...state, sets: state.sets.map(value => value === set ? { ...value, pinned: !value.pinned } : value) })}>{set.pinned ? (zh ? '取消置顶' : 'Unpin') : (zh ? '置顶' : 'Pin')}</Button>
                  <Button size="compact" variant="ghost" onClick={() => open({ type: 'edit', set })}>{zh ? '编辑' : 'Edit'}</Button>
                  <Button size="compact" variant="ghost" onClick={() => open({ type: 'edit', set, copy: true })}>{zh ? '复制' : 'Duplicate'}</Button>
                  <Button size="compact" variant="ghost" onClick={() => setConfirm(set.id)}>{zh ? '删除' : 'Delete'}</Button>
                  {canUpdate && <Button size="compact" onClick={() => open({ type: 'edit', set, update: true })}>{zh ? '用当前分支更新…' : 'Update from current…'}</Button>}
                  <Button size="compact" onClick={() => open({ type: 'switch', request: switchToSet(state, set) })}>{zh ? '预览切换' : 'Review switch'}</Button>
                </>}
              </div>
            </>}
          </div>
        </section>;
      })}
    </main>
    <footer className="git-operation-dialog-actions">
      <Button onClick={() => open({ type: 'create' })}>{zh ? '多仓新建分支…' : 'Create branches…'}</Button>
      <Button variant="primary" onClick={() => open({ type: 'edit' })}>{zh ? '保存当前分支组合…' : 'Save current branch set…'}</Button>
    </footer>
  </GitOperationDialog>;
}
