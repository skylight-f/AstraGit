import { useMemo, useState } from 'react';
import { gitBranchNameIssue } from '@astragit/shared';
import { Button } from '../../../ui/Button.js';
import { CheckboxField, Select, TextInput } from '../../../ui/FormControls.js';
import type { ProjectGitRepositoryWorkbenchItem as Repository } from '../api/gitContracts.js';
import { GitOperationDialog, GitOperationDialogHeader } from '../components/GitOperationDialog.js';
import { branchCreationChoices, currentRef, displayRef, moduleParents, sharedLocalBranches, updatedTargets, type BranchBase, type BranchChoice, type BranchSet, type SetRef } from './branchSets.js';
import { branchOptions, choiceValue, resolveBranchChoice, uniformBranchOptions } from './branchSetChoices.js';
import type { ReviewedBranch, SwitchRequest } from './branchSetPlan.js';

type SelectionDetail = { base?: BranchBase; existing?: ReviewedBranch };
type EditorDraft = {
  name: string; branch: string; save: boolean; checked: Set<string>; refs: Map<string, BranchChoice>;
  reuse?: Set<string>; details?: Map<string, SelectionDetail>;
};
export type EditorRequest = ({ type: 'edit'; set?: BranchSet; copy?: boolean; quick?: boolean; update?: boolean } | { type: 'create'; initialBranch?: string; selectedId?: string }) & { draft?: EditorDraft };

/** A uniform creation becomes a per-repository switch if a target was changed.
 * Carry the chosen sources back to the form, never a runnable preview. */
export function editReviewedSelection(editor: EditorRequest, review: SwitchRequest, repositories: Repository[]): EditorRequest {
  const draft = editor.draft;
  if (!draft) return editor;
  const create = editor.type === 'create' && review.targets.every(({ ref }) => ref.kind === 'branch' && ref.name === draft.branch.trim());
  const refs = editor.type === 'create' && !create
    ? new Map<string, BranchChoice>(repositories.map(repo => [repo.relativePath, currentRef(repo)])) : new Map(draft.refs);
  const details = new Map(draft.details);
  const reuse = create ? new Set(draft.reuse) : new Set<string>();
  for (const { path, ref } of review.targets) {
    const base = review.create?.bases.get(path);
    const existing = review.reviewedExisting?.get(path);
    details.delete(path);
    if (existing) details.set(path, { existing });
    if (create) {
      if (base) { refs.set(path, base); reuse.delete(path); }
      else reuse.add(path);
    } else {
      refs.set(path, ref);
      if (base) details.set(path, { base });
    }
  }
  if (create) return { ...editor, draft: { ...draft, refs, reuse, details } };
  return { type: 'edit', quick: true, draft: { ...draft, name: draft.name || review.save?.name || '', branch: '', refs, reuse, details } };
}

export function BranchSetEditor(props: {
  request: EditorRequest;
  zh: boolean;
  repositories: Repository[];
  sets: BranchSet[];
  error: string;
  onClose: () => void;
  onSave: (set: BranchSet, apply: boolean) => void;
  onReview: (request: SwitchRequest, editor: EditorRequest) => void;
}) {
  const { request, zh, repositories } = props;
  const create = request.type === 'create';
  const quick = !create && request.quick;
  const draft = request.draft;
  const original = create ? undefined : request.set;
  const editing = original && request.type === 'edit' && !request.copy ? original : undefined;
  const updating = !create && request.update && editing;
  const savedRefs = new Map(updating ? updating.targets.map(item => [item.path, item.ref]) : []);
  const title = create ? (zh ? '多仓新建分支' : 'Create branches across repositories') : quick ? (zh ? '多仓切换分支' : 'Switch branches across repositories')
    : updating ? (zh ? '用当前分支更新组合' : 'Update set from current branches')
    : editing ? (zh ? '编辑分支组合' : 'Edit branch set') : (zh ? '保存分支组合' : 'Save branch set');
  const [name, setName] = useState(() => draft?.name ?? (original ? original.name + (editing ? '' : zh ? ' 副本' : ' copy') : ''));
  const [branch, setBranch] = useState(draft?.branch ?? (create ? request.initialBranch ?? '' : ''));
  const [reuse, setReuse] = useState(() => draft?.reuse ?? new Set<string>());
  const [details, setDetails] = useState(() => draft?.details ?? new Map<string, SelectionDetail>());
  const clearDetails = (paths: string[]) => {
    const next = new Map(details);
    for (const path of paths) next.delete(path);
    setDetails(next);
  };
  const [save, setSave] = useState(draft?.save ?? !quick);
  const [checked, setChecked] = useState(() => draft?.checked ?? new Set(original?.targets.map(item => item.path) ??
    repositories.filter(repo => create ? repo.id === (request.selectedId ?? repositories[0]?.id) : !!repo.snapshot.headSha).map(repo => repo.relativePath)));
  const [refs, setRefs] = useState(() => {
    const refs = new Map<string, BranchChoice>(repositories.map(repo => [repo.relativePath, currentRef(repo)]));
    for (const target of updating ? updatedTargets(updating, repositories) : original?.targets ?? []) refs.set(target.path, target.ref);
    return draft?.refs ?? refs;
  });
  const parents = moduleParents(repositories);
  const byPath = new Map(repositories.map(repo => [repo.relativePath, repo]));
  const selectable = [...refs.keys()].filter(path => byPath.get(path)?.snapshot.headSha);
  const allSelected = selectable.length > 0 && selectable.every(path => checked.has(path));
  const selected = useMemo(() => repositories.filter(repo => checked.has(repo.relativePath)), [repositories, checked]);
  const creation = useMemo(() => create ? branchCreationChoices(selected, branch.trim(), refs, reuse) : undefined, [create, selected, branch, refs, reuse]);
  const common = useMemo(() => quick ? uniformBranchOptions(selected, zh)
    : sharedLocalBranches(selected.filter(repo => !creation?.existing.has(repo.relativePath))).map(value => ({ value, label: value })), [selected, creation, quick, zh]);
  const comboName = name.trim() || (create ? branch.trim() : '');
  const missing = [...checked].some(path => !byPath.has(path));
  const unavailable = selected.some(repo => {
    if (creation?.existing.has(repo.relativePath)) return false;
    const ref = refs.get(repo.relativePath)!;
    return !repo.snapshot.headSha || (!quick && ref.kind === 'branch' && !repo.snapshot.localBranches.includes(ref.name)) ||
      (ref.kind === 'remote' && !resolveBranchChoice(repo, ref)) ||
      (ref.kind === 'parent' && !checked.has(parents.get(repo.relativePath)?.repository.relativePath ?? ''));
  });
  const duplicate = save && props.sets.some(set => set.name === comboName && set.id !== editing?.id);
  const problem = duplicate ? (zh ? '已有同名组合，请更换名称。' : 'A set with this name already exists.')
    : missing ? (zh ? '请取消勾选找不到的仓库，或重新载入项目。' : 'Deselect missing repositories or reload the project.')
      : unavailable ? (zh ? '请选择有效分支。跟随父仓时，需要同时勾选父仓库。' : 'Choose valid branches. Include the parent when following its commit.')
        : create && branch.trim() && gitBranchNameIssue(branch.trim()) ? (zh ? '分支名不符合 Git 命名规则。' : 'Invalid Git branch name.')
          : creation?.requiresChoice ? (zh ? '请确认哪些仓库使用已有分支，或取消勾选这些仓库。' : 'Confirm the existing branches to use or deselect those repositories.') : '';
  const invalid = !checked.size || (save && !comboName) || !!problem || (create && (!branch.trim() || checked.size < 2));
  const updateSelected = (ref?: SetRef) => {
    const next = new Map(refs);
    for (const repo of selected) if (!creation?.existing.has(repo.relativePath)) next.set(repo.relativePath, ref ?? currentRef(repo));
    if (quick) clearDetails(selected.map(repo => repo.relativePath));
    setRefs(next);
  };
  const submit = (apply: boolean) => {
    if (invalid) return;
    const bases = new Map<string, BranchBase>(creation?.bases);
    const reviewedExisting = new Map<string, ReviewedBranch>();
    const set: BranchSet = {
      ...editing, id: editing?.id ?? crypto.randomUUID(), name: comboName,
      targets: selected.map(repo => {
        const path = repo.relativePath;
        const detail = details.get(path);
        if (detail?.existing) reviewedExisting.set(path, detail.existing);
        if (create) return { path, ref: { kind: 'branch', name: branch.trim() } };
        const { ref, base } = resolveBranchChoice(repo, refs.get(path)!)!;
        const source = base ?? detail?.base;
        if (source) bases.set(path, source);
        return { path, ref };
      }),
    };
    if (!create && !quick) return props.onSave(set, apply);
    props.onReview({
      targets: set.targets, name: comboName || (zh ? '本次切换不保存组合' : 'Switch without saving a set'),
      setId: save ? set.id : undefined, save: save ? set : undefined, create: bases.size ? { bases } : undefined,
      reviewedExisting: reviewedExisting.size ? reviewedExisting : undefined,
    }, { ...request, draft: { name, branch, save, checked, refs, reuse, details } });
  };
  return <GitOperationDialog role="dialog" className="git-set-dialog" aria-label={title} onDismiss={props.onClose}>
    <GitOperationDialogHeader zh={zh} title={title} onClose={props.onClose}
      detail={create ? (zh ? '选择至少两个仓库和各自的起点。预检确认后创建并签出。' : 'Select at least two repositories and their starting points. Review before creating.')
        : updating ? (zh ? '核对原组合与当前分支。保留跟随父仓的设置，保存只更新本机记录。' : 'Review changes to this local set. Submodules following their parent keep that setting.')
        : quick ? (zh ? '可统一选择分支。缺少本地分支时，在预检中选择起点。未勾选的仓库保持不变。' : 'Choose a shared name or individual targets. Pick sources for missing branches in review. Unselected repositories stay unchanged.')
        : (zh ? '仅记录勾选的仓库。保存不会切换分支，也不会保存文件修改。' : 'Only selected repositories are included. Saving does not switch branches or store file changes.')} />
    <main>
      {create && <label className="git-set-field">{zh ? '分支名称' : 'Branch name'}
        <TextInput data-modal-initial-focus value={branch} placeholder="feature/…" onChange={event => {
          setBranch(event.currentTarget.value); setReuse(new Set()); setDetails(new Map());
        }} />
      </label>}
      {(create || quick) && <CheckboxField checked={save} onChange={event => setSave(event.currentTarget.checked)}>{zh ? '同时保存为分支组合' : 'Save as a branch set'}</CheckboxField>}
      {save && <label className="git-set-field">{zh ? '组合名称' : 'Set name'}
        <TextInput data-modal-initial-focus={!create || undefined} value={name} maxLength={100} placeholder={create ? branch.trim() : zh ? '输入需求或任务名称' : 'Feature or task name'}
          onChange={event => setName(event.currentTarget.value)} />
      </label>}
      <div className="git-set-tools">
        <CheckboxField checked={allSelected} onChange={event => setChecked(new Set(event.currentTarget.checked ? selectable : []))}>{zh ? '全选' : 'Select all'}</CheckboxField>
        <Button variant="ghost" size="compact" disabled={!selected.length} onClick={() => updateSelected()}>{zh ? '使用当前分支' : 'Use current branches'}</Button>
        {common.length > 0 && <Select density="compact" value="" ariaLabel={zh ? '统一选择分支' : 'Choose a common branch'} searchable popoverMinWidth={320}
          options={[{ value: '', label: zh ? '统一选择分支…' : 'Common branch…', disabled: true }, ...common]}
          onChange={value => updateSelected({ kind: 'branch', name: value })} />}
      </div>
      <table className="git-set-table">
        <thead><tr><th>{zh ? '仓库' : 'Repository'}</th><th>{updating ? (zh ? '原组合' : 'Saved target') : (zh ? '当前分支' : 'Current branch')}</th><th>{create ? (zh ? '起点或已有分支' : 'Base or existing branch') : updating ? (zh ? '更新为' : 'New target') : (zh ? '目标分支' : 'Target branch')}</th></tr></thead>
        <tbody>{[...refs].map(([path, ref]) => {
          const repository = byPath.get(path);
          const included = checked.has(path);
          const detail = included ? details.get(path) : undefined;
          const current = updating ? savedRefs.get(path) : repository && currentRef(repository);
          const choices = included && repository ? branchOptions(repository, zh, { mode: create ? 'base' : quick ? 'target' : 'saved',
            targetName: branch.trim(), parent: parents.has(path), extra: [current, ref] }) : [];
          const unavailableLabel = detail ? '' : quick && ref.kind === 'branch' ? (zh ? '（待补建）' : ' (choose source)') : (zh ? '（不可用）' : ' (unavailable)');
          if (!choices.some(option => option.value === choiceValue(ref))) choices.unshift({ ref, value: choiceValue(ref), label: displayRef(ref, zh) + unavailableLabel, disabled: true });
          return <tr key={path} data-selected={included}>
            <td title={path}><CheckboxField checked={included} disabled={!included && (!repository || !repository.snapshot.headSha)} onChange={event => {
              const next = new Set(checked);
              if (event.currentTarget.checked) next.add(path); else next.delete(path);
              setChecked(next);
            }}>{repository?.name ?? path}</CheckboxField>
              {path !== '.' && <small>{path}</small>}
            </td>
            <td>{current ? <code title={current.kind === 'commit' ? current.sha : displayRef(current, zh)}>{displayRef(current, zh)}</code> : repository ? '—' : (zh ? '仓库不可用' : 'Unavailable')}</td>
            <td>{included && repository && (creation?.existing.has(path) || reuse.has(path)) ?
              <CheckboxField checked={reuse.has(path)} aria-label={repository.name + (zh ? ' 使用已有分支' : ' use existing branch')} onChange={event => {
                const next = new Set(reuse);
                if (event.currentTarget.checked) next.add(path); else next.delete(path);
                clearDetails([path]);
                setReuse(next);
              }}>{creation?.existing.has(path) ? (zh ? '使用已有分支，不重建' : 'Use existing branch') : (zh ? '分支已移除，取消勾选后可新建' : 'Branch removed. Uncheck to create.')}</CheckboxField>
              : included && repository ? <Select density="compact" searchable popoverMinWidth={320} options={choices} value={choiceValue(ref)} ariaLabel={(repository.name + (create ? (zh ? ' 起点' : ' base') : (zh ? ' 目标分支' : ' target branch')))}
              onChange={value => {
                const target = choices.find(item => item.value === value && !item.disabled)?.ref;
                if (target) { clearDetails([path]); setRefs(new Map(refs).set(path, target)); }
              }} /> : <small>{zh ? '保持不变' : 'Leave unchanged'}</small>}
              {detail?.base && <small>{zh ? '将新建 · ' : 'Create · '}{displayRef(detail.base, zh)}</small>}
              {detail?.existing && <small>{zh ? '使用已有分支 · ' : 'Use existing branch · '}{detail.existing.targetSha.slice(0, 10)}</small>}
            </td>
          </tr>;
        })}</tbody>
      </table>
      {(problem || props.error) && <p role="alert">{problem || props.error}</p>}
    </main>
    <footer className="git-operation-dialog-actions">
      <span>{zh ? `已选 ${checked.size} 个仓库` : `${checked.size} selected`}</span>
      <Button onClick={props.onClose}>{zh ? '取消' : 'Cancel'}</Button>
      {!create && !quick && <Button disabled={invalid} onClick={() => submit(true)}>{zh ? '保存并预览切换' : 'Save and review switch'}</Button>}
      <Button variant="primary" disabled={invalid} onClick={() => submit(false)}>{creation?.bases.size ? (zh ? '预览新建分支' : 'Review creation') : quick || create ? (zh ? '预览切换' : 'Review switch') : updating ? (zh ? '更新组合' : 'Update set') : (zh ? '保存组合' : 'Save set')}</Button>
    </footer>
  </GitOperationDialog>;
}
