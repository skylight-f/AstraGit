import type { GitBranchSwitchPreview, ProjectGitSwitchAction } from '@astragit/git-core';
import { describeUserFacingError } from '@astragit/shared';
import type { ProjectGitActionResponse, ProjectGitRepositoryWorkbenchItem as Repository } from '../api/gitContracts.js';
import { gitFailureCode } from '../workbench/gitOperationFeedback.js';
import { currentRef, moduleParents, sameRef, sameTargets, type BranchBase, type BranchSet, type BranchSetState, type FixedRef, type IncompleteSwitch, type PreviousBranches, type SetRef, type SetTarget } from './branchSets.js';

export type ReviewedBranch = Pick<GitBranchSwitchPreview, 'targetSha' | 'upstreamRef'>;
export interface SwitchRequest {
  targets: SetTarget[];
  name: string;
  setId?: string;
  back?: boolean;
  create?: { bases: Map<string, BranchBase> };
  adjusted?: boolean;
  reviewedExisting?: Map<string, ReviewedBranch>;
  save?: BranchSet;
  resume?: IncompleteSwitch;
  restoreHash?: string;
}

export function resumeBranchSwitch(state: BranchSetState): SwitchRequest | undefined {
  const pending = state.incomplete;
  if (!pending || !state.previous) return undefined;
  const { name, targets, setId, back, bases, restoreHash } = pending;
  const save = pending.saveAsSet && setId && !state.sets.some(set => set.id === setId || set.name === name)
    ? { id: setId, name, targets } : undefined;
  return {
    name, targets, back, restoreHash, resume: pending, save, adjusted: pending.adjusted, setId: pending.saveAsSet && !save ? undefined : setId,
    create: bases ? { bases: new Map(bases.map(item => [item.path, item.ref])) } : undefined,
  };
}

export function switchToSet(state: BranchSetState, set: BranchSet): SwitchRequest {
  const resume = resumeBranchSwitch(state);
  if (resume && !resume.back && resume.setId === set.id) return resume;
  return { name: set.name, setId: set.id, targets: set.targets };
}
export interface SwitchRow {
  target: SetTarget;
  repository?: Repository;
  action?: ProjectGitSwitchAction;
  preview?: GitBranchSwitchPreview;
  /** A possible collision is read-only evidence, never a runnable preview. */
  existing?: GitBranchSwitchPreview;
  errorCode?: string;
  error?: string;
}
type Inspect = (repository: Repository, action: ProjectGitSwitchAction) => Promise<GitBranchSwitchPreview>;

export type SwitchEdit = { kind: 'target'; ref: SetRef; base?: BranchBase } | { kind: 'source'; base: BranchBase } | { kind: 'reuse' };

/** Edits only change the next review. Keep the original return point and any
 * completed work, and never mutate the saved set that initiated the switch. */
export function reviseSwitch(request: SwitchRequest, row: SwitchRow, edit: SwitchEdit, completed: ReadonlySet<string>): SwitchRequest {
  const { path, ref } = row.target;
  if (request.back || request.restoreHash || completed.has(path) || !row.repository ||
    !request.targets.some(item => item.path === path && sameRef(item.ref, ref))) return request;
  const next = edit.kind === 'target' ? edit.ref : ref;
  const changed = !sameRef(next, ref);
  const bases = new Map(request.create?.bases);
  const reviewed = new Map(request.reviewedExisting);
  if (edit.kind === 'reuse') {
    if (!row.existing || ref.kind !== 'branch') return request;
    const { targetSha, upstreamRef } = row.existing;
    reviewed.set(path, { targetSha, upstreamRef });
    bases.delete(path);
  } else {
    if (edit.kind === 'target' && !changed || edit.base && next.kind !== 'branch') return request;
    reviewed.delete(path);
    if (edit.base) bases.set(path, edit.base);
    else bases.delete(path);
  }
  const targets = request.targets.map(item => item.path === path ? { path, ref: next } : item);
  return {
    ...request, targets, create: bases.size ? { bases } : undefined, reviewedExisting: reviewed.size ? reviewed : undefined,
    save: request.save && { ...request.save, targets },
    adjusted: request.adjusted || changed && !!request.setId && !request.save,
    setId: changed && !request.save ? undefined : request.setId,
  };
}

export function refAction(ref: FixedRef): ProjectGitSwitchAction {
  return ref.kind === 'branch' ? { type: 'checkout', branchName: ref.name } : { type: 'checkout_revision', revision: ref.sha };
}

function createAction(name: string, base: BranchBase): Extract<ProjectGitSwitchAction, { type: 'create_branch' }> {
  return base.kind === 'remote'
    ? { type: 'create_branch', branchName: name, baseRef: 'refs/remotes/' + base.name, trackRemote: true }
    : { type: 'create_branch', branchName: name, baseRef: base.kind === 'branch' ? 'refs/heads/' + base.name : base.sha };
}
export function sourceRef(preview: GitBranchSwitchPreview): FixedRef {
  return preview.branch === null ? { kind: 'commit', sha: preview.headSha } : { kind: 'branch', name: preview.branch };
}
export function destinationRef(row: SwitchRow): FixedRef | undefined {
  if (row.target.ref.kind !== 'parent') return row.target.ref;
  return row.preview ? { kind: 'commit', sha: row.preview.targetSha } : undefined;
}

export function switchError(reason: unknown, zh: boolean): string {
  const messages: Record<string, [string, string]> = {
    ASTRAGIT_GIT_BRANCH_CHECKED_OUT: ['分支已被其他工作树占用', 'Checked out in another worktree'],
    ASTRAGIT_GIT_BRANCH_EXISTS: ['分支已存在或名称冲突', 'Branch already exists or conflicts with another name'],
    ASTRAGIT_GIT_BRANCH_NAME_CONFLICT: ['与已有分支路径冲突，请更换目标分支', 'Name conflicts with an existing branch path. Change the target.'],
    ASTRAGIT_GIT_BRANCH_NOT_FOUND: ['本地分支不存在', 'Local branch missing'],
    ASTRAGIT_GIT_SWITCH_REMOTE_MISSING: ['远程分支不可用，请先抓取或更换起点', 'Remote branch unavailable. Fetch or change the source.'],
    ASTRAGIT_GIT_SWITCH_BASE_MISSING: ['本地起点不可用，请重新选择', 'Local source unavailable. Choose another one.'],
    ASTRAGIT_GIT_REF_NOT_FOUND: ['本地找不到目标提交，请先获取', 'Target commit missing. Fetch it first.'],
    ASTRAGIT_GIT_SWITCH_NO_HEAD: ['仓库尚无提交', 'Repository has no commits'],
    ASTRAGIT_GIT_SWITCH_STAGED_MODULE: ['请先处理已暂存的子模块引用', 'Review staged submodule changes first'],
    ASTRAGIT_GIT_SWITCH_MODULE_CHANGED: ['目标版本移除了子模块，请单独切换', 'Target removes a submodule. Switch separately.'],
    ASTRAGIT_GIT_SWITCH_CHANGED: ['仓库已变化，请重新预检', 'Repository changed. Check again.'],
    ASTRAGIT_GIT_CHECKOUT_CONFLICTED: ['请先完成 Git 操作并解决冲突', 'Finish the Git operation and resolve conflicts first'],
  };
  return messages[gitFailureCode(reason) ?? '']?.[zh ? 0 : 1] ?? describeUserFacingError(reason, zh ? 'zh-CN' : 'en').message;
}

/** Parent previews resolve the gitlinks in the *destination* tree. A partial
 * plan with even one missing repository/commit must never start writing. */
export async function planBranchSwitch(request: SwitchRequest, repositories: Repository[], inspect: Inspect, zh: boolean, completed = new Set(request.resume?.completed)): Promise<SwitchRow[]> {
  const parents = moduleParents(repositories);
  const byPath = new Map(repositories.map(repo => [repo.relativePath, repo]));
  const rows: SwitchRow[] = [];
  const ordered = [...request.targets].sort((a, b) => depth(a.path) - depth(b.path));
  const results = new Map<string, SwitchRow>();
  async function check(target: SetTarget): Promise<SwitchRow> {
    const { ref, path } = target;
    const repository = byPath.get(path);
    if (!repository) return { target, error: zh ? '找不到仓库，请刷新或编辑组合' : 'Missing repository. Refresh or edit the set.' };
    let action: ProjectGitSwitchAction;
    // Only confirmed creations are reused. An unconfirmed create that now
    // collides with a branch must fail preflight, not be silently adopted.
    const base = completed.has(path) ? undefined : request.create?.bases.get(path);
    if (ref.kind === 'parent') {
      const parent = parents.get(path);
      const sha = parent && results.get(parent.repository.relativePath)?.preview?.submoduleHeads[parent.path];
      if (!sha || typeof sha !== 'string') return { target, repository, error: zh ? '未找到父仓的目标提交，请检查父仓' : 'Check the target commit in the parent repository' };
      action = { type: 'checkout_revision', revision: sha };
    } else if (base && ref.kind === 'branch') {
      action = createAction(ref.name, base);
    } else action = refAction(ref);
    try {
      const preview = await inspect(repository, action);
      const reviewed = request.reviewedExisting?.get(path);
      if (reviewed && (reviewed.targetSha !== preview.targetSha || reviewed.upstreamRef !== preview.upstreamRef)) {
        return { target, repository, action, existing: preview, error: zh ? '已有分支发生变化，请重新确认' : 'The existing branch changed. Review it again.' };
      }
      return { target, repository, action, preview };
    } catch (reason) {
      const errorCode = gitFailureCode(reason);
      if (errorCode === 'ASTRAGIT_GIT_BRANCH_EXISTS' && action.type === 'create_branch') {
        // This can be a branch created before a crash, an unrelated branch
        // or a prefix conflict. Only an exact, available checkout is reusable.
        try {
          const existing = await inspect(repository, { type: 'checkout', branchName: action.branchName });
          return { target, repository, action, errorCode, error: switchError(reason, zh), existing };
        } catch (collision) {
          if (gitFailureCode(collision) !== 'ASTRAGIT_GIT_BRANCH_NOT_FOUND') {
            return { target, repository, action, errorCode: gitFailureCode(collision), error: switchError(collision, zh) };
          }
        }
      }
      return { target, repository, action, errorCode, error: switchError(reason, zh) };
    }
  }
  for (let i = 0; i < ordered.length;) {
    const first = ordered[i]!;
    const group = [first];
    i++;
    while (ordered[i] && group.length < 4 && depth(ordered[i]!.path) === depth(first.path)) group.push(ordered[i++]!);
    const checked = await Promise.all(group.map(check));
    for (const row of checked) results.set(row.target.path, row);
    rows.push(...checked);
  }
  return rows;
}

function depth(path: string) { return path === '.' ? 0 : path.split('/').length; }

export function samePlan(before: SwitchRow[], now: SwitchRow[]) {
  return before.length === now.length && now.every((row, index) => row.preview && row.repository?.id === before[index]?.repository?.id &&
    row.preview.fingerprint === before[index]?.preview?.fingerprint);
}

/** A retry extends the original return target. Already completed repositories
 * must not replace the branches from before the first attempt. */
export function recordOrigin(previous: PreviousBranches, row: SwitchRow): PreviousBranches {
  if (!row.preview || row.preview.unchanged || previous.targets.some(item => item.path === row.target.path)) return previous;
  return { ...previous, targets: [...previous.targets, { path: row.target.path, ref: sourceRef(row.preview) }] };
}

export type SwitchProgress = { status: 'running' | 'failed' | 'done'; message: string };
export type ChangeHandling = 'stash' | 'carry';

/** Keep choices only for the exact reviewed worktree and operation. A single
 * remaining dirty row uses the main selector, so it cannot hide an override. */
export function reviewChangeHandling(before: SwitchRow[], after: SwitchRow[], strategy: ChangeHandling | 'stop', overrides: ReadonlyMap<string, ChangeHandling>) {
  const next = new Map<string, ChangeHandling>();
  if (strategy === 'stop') return { strategy, overrides: next, reset: false };
  const prior = new Map(before.map(row => [row.target.path, row]));
  let reset = false;
  for (const row of after) {
    if (!row.preview || row.preview.unchanged || !row.preview.changedFiles.length) continue;
    const path = row.target.path;
    const previous = prior.get(path);
    const keep = previous?.repository?.id === row.repository?.id && previous?.preview?.fingerprint === row.preview.fingerprint;
    const choice = overrides.get(path) ?? strategy;
    if (!keep && choice === 'carry') reset = true;
    next.set(path, keep ? choice : 'stash');
  }
  const defaultChoice = next.size === 1 ? [...next.values()][0]! : reset || !next.size ? 'stash' : strategy;
  for (const [path, choice] of next) if (choice === defaultChoice) next.delete(path);
  return { strategy: defaultChoice, overrides: next, reset };
}

export type SwitchResult = { outcome: 'completed' | 'conflict' | null; error?: unknown; response?: ProjectGitActionResponse };
export interface SwitchAttempt {
  source?: BranchSet;
  origin: PreviousBranches;
  completed: Set<string>;
  pendingCreation?: IncompleteSwitch['pendingCreation'];
}
export function startSwitchAttempt(source?: BranchSet, resumeState?: BranchSetState): SwitchAttempt {
  if (resumeState?.incomplete && resumeState.previous) {
    const origin = resumeState.previous;
    return { origin, source: resumeState.sets.find(set => set.id === origin.setId), completed: new Set(resumeState.incomplete.completed),
      pendingCreation: resumeState.incomplete.pendingCreation };
  }
  return { source, origin: { setId: source?.id, name: source?.name, targets: [] }, completed: new Set() };
}

function checkpoint(request: SwitchRequest, completed: Set<string>, pendingCreation?: IncompleteSwitch['pendingCreation'], pendingStashPath?: string): IncompleteSwitch {
  const { name, setId, targets, back, create, save, restoreHash, adjusted } = request;
  return { name, setId, targets, back, restoreHash, adjusted, pendingCreation, pendingStashPath, saveAsSet: !!save, completed: [...completed],
    bases: create && [...create.bases].map(([path, ref]) => ({ path, ref })) };
}

function field(error: unknown, key: string) {
  const value = error && typeof error === 'object' ? (error as Record<string, unknown>)[key] : undefined;
  return typeof value === 'string' ? value : undefined;
}

/** Two choices can share a target name and even the same commit while
 * configuring different upstreams. Reject an earlier row after a source edit. */
function matchesRequest(row: SwitchRow, request: SwitchRequest, completed: ReadonlySet<string>) {
  const { target: { path, ref }, preview, action } = row;
  if (!preview || !action || !row.repository || row.error || row.existing || path !== row.repository.relativePath) return false;
  const base = !completed.has(path) && request.create?.bases.get(path);
  if (base) {
    if (ref.kind !== 'branch' || action.type !== 'create_branch' || action.branchName !== ref.name) return false;
    const expected = createAction(ref.name, base);
    return action.baseRef === expected.baseRef && !!action.trackRemote === !!expected.trackRemote &&
      (!expected.trackRemote || preview.upstreamRef === expected.baseRef);
  }
  if (ref.kind === 'branch') {
    const review = request.reviewedExisting?.get(path);
    return action.type === 'checkout' && action.branchName === ref.name &&
      (!review || review.targetSha === preview.targetSha && review.upstreamRef === preview.upstreamRef);
  }
  return action.type === 'checkout_revision' && action.revision === preview.targetSha && (ref.kind === 'parent' || ref.sha === action.revision);
}

/** Checkpoint the return refs before every write. A verified refusal replaces
 * the provisional checkpoint with the last successful one. An uncertain write
 * keeps it for review and never triggers automatic retries or forced resets. */
export async function runBranchSwitch(request: SwitchRequest, rows: SwitchRow[], state: BranchSetState, attempt: SwitchAttempt, options: {
  zh: boolean;
  strategy: ChangeHandling | 'stop';
  overrides?: ReadonlyMap<string, ChangeHandling>;
  stopped: () => boolean;
  save: (next: BranchSetState) => boolean;
  execute: (repository: Repository, action: ProjectGitSwitchAction) => Promise<SwitchResult>;
  report: (path: string, status: SwitchProgress['status'], text: string) => void;
}): Promise<boolean> {
  const { zh, save, report, strategy } = options;
  if (!rows.length || !sameTargets(request.targets, rows.map(row => row.target)) ||
      request.save && !sameTargets(request.save.targets, request.targets) ||
      rows.some(row => !matchesRequest(row, request, attempt.completed))) return false;
  if (strategy !== 'stash' && strategy !== 'carry' && strategy !== 'stop') return false;
  if (options.overrides && [...options.overrides.values()].some(value => value !== 'stash' && value !== 'carry')) return false;
  if (strategy === 'stop' && rows.some(row => !row.preview!.unchanged && row.preview!.changedFiles.length)) return false;
  let next = state;
  for (const row of rows) {
    if (options.stopped()) return false;
    const { target: { path }, preview, action, repository } = row;
    if (!preview || !action || !repository) return false;
    if (preview.unchanged) continue;
    const origin = recordOrigin(attempt.origin, row);
    const creating = action.type === 'create_branch' ? { path, targetSha: preview.targetSha } : undefined;
    const stashBeforeCheckout = !!preview.changedFiles.length && (options.overrides?.get(path) ?? strategy) === 'stash';
    const stashing = stashBeforeCheckout ? path : undefined;
    if (!save({ ...next, previous: origin, incomplete: checkpoint(request, attempt.completed, creating, stashing) })) return false;
    report(path, 'running', zh ? '执行中…' : 'Running…');
    let result: SwitchResult;
    try {
      result = await options.execute(repository, {
        ...action, expectedSwitchFingerprint: preview.fingerprint, stashBeforeCheckout,
      });
    } catch (error) {
      result = { outcome: null, error };
    }
    const reported = result.response?.result.savedStash ?? field(result.error, 'savedStash');
    const hash = reported && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u.test(reported) ? reported : undefined;
    if (hash) {
      const ref = sourceRef(preview);
      const original = attempt.source?.targets.find(item => item.path === path)?.ref;
      const setId = original && (original.kind === 'parent' ? ref.kind === 'commit' : sameRef(original, ref)) ? attempt.source?.id : undefined;
      next = { ...next, stashes: [{ path, ref, hash, setId }, ...next.stashes.filter(item => item.path !== path || item.hash !== hash)] };
    }
    const dest = destinationRef(row);
    const snapshot = result.response?.snapshot;
    const tracked = action.type !== 'create_branch' || !action.trackRemote || !!action.baseRef &&
      snapshot?.branchUpstreamRefs?.[action.branchName] === action.baseRef;
    const confirmed = result.outcome === 'completed' && dest && snapshot && tracked && snapshot.headSha === preview.targetSha &&
      sameRef(dest, currentRef({ ...repository, snapshot }));
    if (confirmed) attempt.completed.add(path);
    const refused = !hash && field(result.error, 'operationStatus') === 'failed_before_write';
    if (!refused) {
      attempt.origin = origin;
      attempt.pendingCreation = confirmed ? undefined : creating;
      next = { ...next, previous: origin, incomplete: checkpoint(request, attempt.completed, attempt.pendingCreation, confirmed || hash ? undefined : stashing) };
    }
    if (!save(next)) {
      report(path, 'failed', zh ? '无法保存结果，请检查仓库和贮藏列表' : 'Could not save the result. Check the repository and stashes.');
      return false;
    }
    if (!confirmed) {
      report(path, 'failed', result.error ? switchError(result.error, zh) : zh ? '未确认完成，请刷新核对' : 'Unconfirmed. Refresh and review.');
      return false;
    }
    report(path, 'done', hash ? (zh ? '已贮藏并切换' : 'Stashed and switched') : (zh ? '已切换' : 'Switched'));
  }
  const targetSet = request.save ?? next.sets.find(set => set.id === request.setId);
  const sets = targetSet ? [targetSet, ...next.sets.filter(set => set.id !== targetSet.id)] : next.sets;
  const finished = request.resume || request.back || attempt.origin.targets.length > 0;
  return save({ ...next, sets, selectedId: targetSet?.id, incomplete: finished ? undefined : next.incomplete });
}
