import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { CaretRightIcon } from '@phosphor-icons/react/dist/csr/CaretRight';
import { Button } from '../../../ui/Button.js';
import type { ProjectGitCommitDetail } from '../api/gitContracts.js';
import { SideBySideDiff } from '../diff/ProjectGitDiffViewer.js';
import { Select } from '../../../ui/FormControls.js';
import { GitOperationDialog, GitOperationDialogHeader } from '../components/GitOperationDialog.js';
import { GitFileTypeIcon } from '../components/GitFileStatusIcon.js';
import { GitOperationProgress, GitOperationStopButton } from '../components/GitOperationProgress.js';
import { currentRef, displayRef, moduleParents, type BranchSet, type PreviousBranches, type SetStash } from './branchSets.js';
import { BranchSetAdjustment } from './BranchSetAdjustment.js';
import { destinationRef, sourceRef, switchError, type SwitchRequest } from './branchSetPlan.js';
import { useBranchSetSwitch, type SwitchProps, type SwitchRuntime } from './useBranchSetSwitch.js';

export type { SwitchRuntime } from './useBranchSetSwitch.js';

function LocalFiles({ files, overlaps, zh }: { files: string[]; overlaps: Set<string>; zh: boolean }) {
  const paths = [...files.filter(path => overlaps.has(path)), ...files.filter(path => !overlaps.has(path))];
  return <ul className="git-set-local-files" tabIndex={0} aria-label={zh ? '本地修改文件' : 'Locally modified files'}>
    {paths.map(path => {
      const slash = path.lastIndexOf('/');
      return <li key={path} title={path}>
        <GitFileTypeIcon path={path} />
        <span>{path.slice(slash + 1) || path}</span>
        <small>{slash > 0 ? path.slice(0, slash) : ''}</small>
        {overlaps.has(path) && <small data-tone="warning">{zh ? '目标也有改动' : 'Also changed on target'}</small>}
      </li>;
    })}
  </ul>;
}

export function BranchSetSwitch(props: SwitchProps & {
  error: string;
  onClose: () => void;
  onEdit: (set: BranchSet) => void;
  onAdjust?: (request: SwitchRequest) => void;
  onBack: (previous: PreviousBranches) => void;
}) {
  const { runtime: { zh, repositories }, state } = props;
  const [expandedPath, setExpandedPath] = useState<string>();
  const [editingPath, setEditingPath] = useState<string>();
  const focusPath = useRef<string | null>(null);
  const table = useRef<HTMLTableElement>(null);
  const fileListId = useId();
  const { request, revise, pendingCreation, phase, rows, changes, dirty, failed, results, pending, strategy, setStrategy, overrides, setOverride, message, restoreNotice, changed, workingPath,
    locked, stopping, stop, check, apply, restore, completed, handlingReset } = useBranchSetSwitch(props);
  const parents = moduleParents(repositories);
  const paths = new Set(request.targets.map(item => item.path));
  const ready = phase === 'ready';
  const checking = phase === 'checking';
  useLayoutEffect(() => {
    if (!ready || !focusPath.current || !table.current) return;
    const button = [...table.current.querySelectorAll<HTMLButtonElement>('button[data-adjust-path]')].find(item => item.dataset.adjustPath === focusPath.current);
    button?.focus({ preventScroll: true });
    button?.scrollIntoView({ block: 'nearest' });
    focusPath.current = null;
  }, [ready]);
  const previous = state.previous;
  const saved = state.sets.find(set => set.id === request.setId);
  const title = request.restoreHash ? (zh ? '恢复组合修改' : 'Restore saved changes') : request.resume ? (zh ? '继续上次切换' : 'Resume switch')
    : request.back ? (zh ? '返回切换前的分支' : 'Return to previous branches')
    : request.create ? (zh ? '新建并签出分支' : 'Create and check out branches') : props.onAdjust ? (zh ? '确认多仓切换' : 'Review branch switch') : (zh ? '切换分支组合' : 'Switch branch set');
  const continuing = !!request.resume || changed;
  const pendingStashPath = continuing && !locked ? state.incomplete?.pendingStashPath : undefined;
  const creates = changes.filter(row => row.action?.type === 'create_branch').length;
  const submitLabel = !changes.length ? (continuing || request.back ? (zh ? '确认完成' : 'Finish') : request.save ? (zh ? '保存组合' : 'Save set') : (zh ? '设为当前组合' : 'Set as current'))
    : request.restoreHash ? (zh ? '切回原分支' : 'Return to original branch')
    : continuing ? (zh ? '继续切换' : 'Resume switch') : creates ? (zh ? '创建并签出' : 'Create and check out')
    : request.back ? (zh ? '确认返回' : 'Return') : props.onAdjust ? (zh ? '切换分支' : 'Switch branches') : (zh ? '切换组合' : 'Switch set');
  const alreadyThere = !changes.length && !continuing && !(request.back && state.incomplete) && !request.save && (!saved || saved.id === state.selectedId);
  const busy = checking || locked || props.runtime.locked;
  const status = phase === 'done' ? (zh ? '已完成切换' : 'Switch complete')
    : phase === 'failed' ? (zh ? '切换未全部完成' : 'Switch incomplete')
      : failed ? (zh ? '预检未通过，未执行切换' : 'Checks failed. Nothing switched.')
        : (zh ? `${rows.length} 个仓库，需切换 ${changes.length} 个` : `${changes.length} of ${rows.length} to switch`);
  return <GitOperationDialog role="dialog" className="git-set-dialog" aria-label={title} dismissDisabled={locked} onDismiss={props.onClose}>
    <GitOperationDialogHeader title={title} detail={request.name} zh={zh} closeDisabled={locked} onClose={props.onClose} />
    <main>
      {checking && <p role="status">{zh ? '正在检查各仓库的分支和本地修改…' : 'Checking branches and local changes…'}</p>}
      {(!checking || rows.length > 0) && <>
        {request.adjusted && <p data-tone="warning">{zh ? '本次调整仅用于此次切换，已保存的组合保持不变。' : 'These adjustments apply to this switch only. Your saved set is unchanged.'}</p>}
        {pendingStashPath && <p role="alert" data-tone="warning">
          {repositories.find(repo => repo.relativePath === pendingStashPath)?.name ?? pendingStashPath} · {zh
            ? '上次贮藏结果待确认。请先核对该仓库的贮藏列表和工作区，避免重复贮藏。'
            : 'Stash outcome unknown. Check this repository’s stashes and worktree before trying again.'}
        </p>}
        {ready && continuing && <p>{zh ? '已重新预检。仅切换尚未到达目标的仓库，返回时仍使用首次切换前的分支。' : 'Checked again. Only unmatched repositories will switch. Return keeps the original branches.'}</p>}
        {ready && !continuing && state.incomplete && !request.back && changes.length > 0 &&
          <p data-tone="warning">{zh ? `开始新的切换将替换“${state.incomplete.name}”的进度和返回记录，已有贮藏会保留。` : `Switching replaces progress and the return point for “${state.incomplete.name}”. Stashes are retained.`}</p>}
        {request.resume?.saveAsSet && !request.save && <p data-tone="warning">{zh ? '已有同名组合。本次只切换，不会覆盖已有组合。' : 'A set with this name exists. Switching will not overwrite it.'}</p>}
        {request.restoreHash && ready && changes.length > 0 && <p>{zh ? '请先切回原分支，再单独确认恢复。此步不会应用贮藏。' : 'Return to the original branch first. The stash will only be applied after separate confirmation.'}</p>}
        {ready && dirty.length > 0 && <div className="git-set-policy">
          <strong>{zh ? '未提交的修改' : 'Uncommitted changes'}</strong>
          {handlingReset && <small role="status" data-tone="warning">{zh ? '目标或本地修改已变化，受影响的仓库已改回贮藏。请重新核对。' : 'Targets or edits changed. Review the affected repositories, which now default to stashing.'}</small>}
          <Select value={strategy} disabled={busy} ariaLabel={zh ? '未提交修改的处理方式' : 'Handle uncommitted changes'} onChange={setStrategy} options={[
            { value: 'stash', label: zh ? '贮藏修改，返回时提示恢复' : 'Stash changes and offer to restore on return' },
            { value: 'carry', label: zh ? '将修改带到目标分支，冲突时停止' : 'Carry changes and stop on conflict' },
            { value: 'stop', label: zh ? '暂不切换，先处理本地修改' : 'Do not switch until I handle changes' },
          ]} />
          {dirty.length > 1 && strategy !== 'stop' && <small>{zh ? '可在表中单独调整。更换统一设置会重置各仓库的选择。' : 'Override individual rows below. Changing this default resets all overrides.'}</small>}
          {dirty.some(row => (overrides.get(row.target.path) ?? strategy) === 'stash') && <small>{zh ? '贮藏包含未跟踪文件。无需切换的仓库保持不变。' : 'Stashes include untracked files. Unchanged repositories stay untouched.'}</small>}
        </div>}
        <table ref={table} className="git-set-table git-set-preview" aria-busy={checking}>
          <thead><tr><th>{zh ? '仓库' : 'Repository'}</th><th>{zh ? '切换前' : 'Before'}</th><th>{zh ? '目标分支 / 提交' : 'Target branch / commit'}</th><th>{zh ? '状态' : 'Status'}</th></tr></thead>
          <tbody>{rows.map(row => {
            const { target, preview, repository } = row;
            const ref = destinationRef(row) ?? target.ref;
            const observed = preview ?? row.existing;
            const before = observed ? sourceRef(observed) : repository && currentRef(repository);
            const result = results.get(target.path);
            const dirtyCount = preview?.changedFiles.length ?? 0;
            const overlapping = new Set(preview?.overlappingFiles);
            const expanded = ready && !preview?.unchanged && dirtyCount > 0 && expandedPath === target.path;
            const handling = overrides.get(target.path) ?? strategy;
            const base = row.action?.type === 'create_branch' ? request.create?.bases.get(target.path) : undefined;
            const editable = (ready || checking) && repository && !request.back && !request.restoreHash && !completed.has(target.path);
            const parent = parents.get(target.path);
            const editing = editingPath === target.path;
            const expectedSha = pendingCreation?.path === target.path ? pendingCreation.targetSha : undefined;
            const text = row.error ?? result?.message ?? (preview?.unchanged ? (completed.has(target.path) ? (zh ? '上次已完成' : 'Already switched') : (zh ? '无需切换' : 'Already there'))
              : phase === 'failed' || stopping ? (zh ? '未执行' : 'Skipped') : dirtyCount ? (zh ? `${dirtyCount} 个文件未提交` : `${dirtyCount} local changes`)
                : row.action?.type === 'create_branch' ? (zh ? '即将新建' : 'Will create') : (zh ? '可以切换' : 'Ready'));
            const tone = row.error || result?.status === 'failed' ? 'error' : result?.status === 'done' ? 'success' : dirtyCount && !preview?.unchanged ? 'warning' : '';
            return <Fragment key={target.path}><tr>
              <td title={target.path}>{repository?.name ?? target.path}{target.path !== '.' && <small>{target.path}</small>}</td>
              <td>{before ? <code>{displayRef(before, zh)}</code> : '—'}</td>
              <td><code title={preview?.targetSha}>{displayRef(ref, zh)}</code>
                {target.ref.kind === 'parent' && <small>{zh ? '跟随父仓 · 分离 HEAD' : 'Parent · detached HEAD'}</small>}
                {base && <small>{base.kind !== 'remote' && (zh ? '起点 ' : 'From ')}{displayRef(base, zh)}</small>}
                {preview && (base || request.reviewedExisting?.has(target.path)) && <small title={preview.targetSha}>{preview.targetSha.slice(0, 10)}</small>}
                {target.ref.kind === 'branch' && !base && !completed.has(target.path) && (request.create || request.reviewedExisting?.has(target.path)) &&
                  <small>{zh ? '使用已有分支' : 'Use existing branch'}</small>}
                {editable && <Button data-adjust-path={target.path} variant="ghost" size="compact" disabled={busy} aria-expanded={editing}
                  aria-label={repository.name + (zh ? ' 调整目标' : ' change target')} onClick={() => setEditingPath(editing ? undefined : target.path)}>
                  {editing ? (zh ? '收起调整' : 'Hide options') : (zh ? '调整目标' : 'Adjust target')}
                </Button>}
              </td>
              <td data-tone={tone}>{expectedSha && row.existing ? (zh ? '上次新建结果待确认' : 'Review interrupted creation')
                : row.existing && row.errorCode === 'ASTRAGIT_GIT_BRANCH_EXISTS' ? (zh ? '同名分支已存在' : 'Branch already exists') : text}
                {ready && completed.has(target.path) && preview && !preview.unchanged && <small data-tone="warning">{zh ? '上次完成后已改变，将重新切换' : 'Changed since completion. Will switch again.'}</small>}
                {dirtyCount > 0 && !preview?.unchanged && ready && <>
                  {dirty.length > 1 && strategy !== 'stop' && <Select density="compact" disabled={busy} value={overrides.get(target.path) ?? 'default'}
                    ariaLabel={(repository?.name ?? target.path) + (zh ? ' 的本地修改' : ' local changes')}
                    onChange={value => setOverride(target.path, value)} options={[
                      { value: 'default', label: strategy === 'stash' ? (zh ? '默认 · 贮藏' : 'Default · Stash') : (zh ? '默认 · 携带' : 'Default · Carry') },
                      { value: 'stash', label: zh ? '贮藏修改' : 'Stash changes' },
                      { value: 'carry', label: zh ? '携带修改' : 'Carry changes' },
                    ]} />}
                  {overlapping.size > 0 && handling === 'carry' && <small data-tone="warning">{zh ? '目标也有改动，Git 可能拒绝切换。' : 'Target changes overlap. Git may refuse to switch.'}</small>}
                  {overlapping.size > 0 && <small>{zh ? `${overlapping.size} 个文件两边都有改动` : `${overlapping.size} overlapping files`}</small>}
                  <Button className="git-set-files-toggle" variant="ghost" size="compact" aria-expanded={expanded} aria-controls={expanded ? fileListId : undefined}
                    onClick={() => setExpandedPath(expanded ? undefined : target.path)}>
                    <CaretRightIcon aria-hidden="true" />{expanded ? (zh ? '收起文件' : 'Hide files') : (zh ? '查看文件' : 'View files')}
                  </Button>
                </>}
              </td>
            </tr>
            {editable && <BranchSetAdjustment row={row} base={base} zh={zh} disabled={busy} expanded={editing}
              canFollow={!!parent && paths.has(parent.repository.relativePath)} expectedSha={expectedSha}
              onChange={edit => {
                if (!revise(row, edit)) return;
                focusPath.current = target.path;
                setEditingPath(undefined);
                setExpandedPath(undefined);
              }} />}
            {expanded && preview && <tr className="git-set-files-row"><td colSpan={4} id={fileListId}>
              <LocalFiles files={preview.changedFiles} overlaps={overlapping} zh={zh} />
            </td></tr>}
            </Fragment>;
          })}</tbody>
        </table>
        {request.create && <p>{ready && creates > 0 && (zh ? `将新建 ${creates} 个分支。` : `${creates} branches will be created. `)}{zh ? '返回时会切回原分支，已创建的分支会保留。' : 'Returning keeps all newly created branches.'}</p>}
        {pending.length > 0 && <div className="git-set-restore">
          <strong>{zh ? '有未恢复的修改' : 'Saved changes available'}</strong>
          <small>{zh ? '恢复会应用贮藏并保留原记录。可稍后从贮藏列表处理。' : 'Applying keeps the stash. You can also restore it later from Stashes.'}</small>
          {pending.map(({ stash, dirty }) => <BranchSetStash key={stash.path + ':' + stash.hash} stash={stash} runtime={props.runtime} busy={busy} dirty={dirty} onRestore={() => void restore(stash)} />)}
        </div>}
        {restoreNotice && <p role="status">{restoreNotice}</p>}
      </>}
      {(message || props.error) && <p role="alert">{message || props.error}</p>}
    </main>
    <footer className="git-operation-dialog-actions">
      {locked ? <>
        <GitOperationProgress repositoryName={rows.find(row => row.target.path === workingPath)?.repository?.name}
          action={phase === 'restoring' ? (zh ? '正在恢复…' : 'Restoring…') : (zh ? '正在切换…' : 'Switching…')} />
        <GitOperationStopButton zh={zh} onStop={stop} stopping={stopping} />
      </> : <>
        {!checking && <span role="status" data-tone={failed || phase === 'failed' ? 'error' : phase === 'done' ? 'success' : ''}>{status}</span>}
        {(phase === 'failed' || ready && (failed || pending.some(item => item.dirty))) && <Button disabled={busy} onClick={() => void check()}>{phase === 'failed' ? (zh ? '重新预检并调整…' : 'Review and adjust…') : (zh ? '重新预检' : 'Check again')}</Button>}
        {saved && ready && !request.back && !continuing && <Button disabled={busy} onClick={() => props.onEdit(saved)}>{zh ? '编辑组合' : 'Edit set'}</Button>}
        {props.onAdjust && ready && !changed && <Button disabled={busy} onClick={() => props.onAdjust?.(request)}>{zh ? '调整选择' : 'Edit selection'}</Button>}
        {changed && previous && <Button disabled={busy} onClick={() => props.onBack(previous)}>{zh ? '回到切换前…' : 'Review return…'}</Button>}
        {ready && <Button disabled={busy} onClick={props.onClose}>{alreadyThere && !failed ? (zh ? '完成' : 'Done') : (zh ? '取消' : 'Cancel')}</Button>}
        {ready && !failed && !alreadyThere && <Button variant="primary" disabled={busy || !!dirty.length && strategy === 'stop' || !rows.length} onClick={() => void apply()}>{submitLabel}</Button>}
        {!ready && !checking && <Button variant="primary" onClick={props.onClose}>{zh ? '完成' : 'Done'}</Button>}
      </>}
    </footer>
  </GitOperationDialog>;
}

export function BranchSetStash({ runtime, stash, busy, dirty, onRestore, onReview, onDismiss }: {
  runtime: SwitchRuntime; stash: SetStash; busy: boolean; dirty?: boolean; onRestore?: () => void; onReview?: () => void; onDismiss?: () => void;
}) {
  const { zh, projectId, client } = runtime;
  const [expanded, setExpanded] = useState(false);
  const [detail, setDetail] = useState<ProjectGitCommitDetail | null>(null);
  const [file, setFile] = useState('');
  const [error, setError] = useState('');
  const repo = runtime.repositories.find(value => value.relativePath === stash.path);
  const entry = repo?.snapshot.stashes.find(item => item.hash === stash.hash);
  const repoId = repo?.id;
  const ref = entry?.ref;
  useEffect(() => {
    if (!expanded || !repoId || !ref) return;
    const controller = new AbortController();
    setError('');
    setDetail(null);
    void client.loadProjectGitCommit(projectId, repoId, ref, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      if (result.commit.hash !== stash.hash) {
        setError(zh ? '贮藏编号已变化，请刷新列表。' : 'The stash number changed. Refresh the list.');
        return;
      }
      setDetail(result);
      setFile(result.files[0]?.path ?? '');
    }).catch(reason => { if (!controller.signal.aborted) setError(switchError(reason, zh)); });
    return () => controller.abort();
  }, [client, expanded, projectId, repoId, ref, stash.hash, zh]);
  const diff = detail?.diff.fileDiffs.find(item => item.newPath === file || item.oldPath === file);
  return <div>
    <span>{repo?.name ?? stash.path} · {displayRef(stash.ref, zh)} · {stash.hash.slice(0, 8)}
      <small>{entry ? new Date(entry.authoredAt).toLocaleString(zh ? 'zh-CN' : 'en-US') : (zh ? '当前列表中未找到贮藏' : 'Stash not listed')}</small>
      {dirty && <small data-tone="warning">{zh ? '原分支有未提交修改，请先处理再恢复。' : 'Resolve local changes on the original branch before restoring.'}</small>}
    </span>
    {entry ? <Button size="compact" disabled={busy} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      {expanded ? (zh ? '收起差异' : 'Hide diff') : (zh ? '查看差异' : 'View diff')}
    </Button> : <Button size="compact" disabled={busy} onClick={runtime.onRefresh}>{zh ? '刷新' : 'Refresh'}</Button>}
    {onReview && entry && <Button size="compact" disabled={busy} onClick={onReview}>{zh ? '预览恢复…' : 'Review restore…'}</Button>}
    {onRestore && <Button size="compact" disabled={busy || dirty || !entry} onClick={onRestore}>{zh ? '恢复修改' : 'Restore changes'}</Button>}
    {onDismiss && <Button size="compact" disabled={busy} onClick={onDismiss}>{zh ? '取消提醒' : 'Dismiss reminder'}</Button>}
    {expanded && entry && <section className="git-set-stash-review">
      {error ? <p role="alert">{error}</p> : !detail ? <p role="status">{zh ? '正在读取差异…' : 'Loading diff…'}</p>
        : !detail.files.length ? <p>{zh ? '没有可显示的文件差异。' : 'No changes to show.'}</p> : <>
          <Select density="compact" ariaLabel={zh ? '贮藏中的文件' : 'Files in stash'} value={file} onChange={setFile} searchable
            options={detail.files.map(item => ({ value: item.path, label: item.path, badge: '+' + item.additions + ' −' + item.deletions }))} />
          <SideBySideDiff zh={zh} title={file} diff={{ ...detail.diff, files: [file], fileDiffs: diff ? [diff] : [] }}
            previewRequest={{ kind: 'project-git', projectId, repositoryId: repoId, path: file, commitHash: stash.hash, stashUntracked: true }} />
        </>}
    </section>}
  </div>;
}
