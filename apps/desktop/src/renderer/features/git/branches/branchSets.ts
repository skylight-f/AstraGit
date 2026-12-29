import type { ProjectGitRepositoryWorkbenchItem as Repository } from '../api/gitContracts.js';
import { submoduleRelativePath } from '../repository/submoduleNavigation.js';

export type FixedRef = { kind: 'branch'; name: string } | { kind: 'commit'; sha: string };
export type SetRef = FixedRef | { kind: 'parent' };
/** A remote is a one-time creation source. A saved set points to the local branch. */
export type RemoteRef = { kind: 'remote'; name: string };
export type BranchBase = FixedRef | RemoteRef;
export type BranchChoice = SetRef | RemoteRef;
export type SetTarget = { path: string; ref: SetRef };
export type BranchSet = { id: string; name: string; targets: SetTarget[]; pinned?: boolean };
export type PreviousBranches = { setId?: string; name?: string; targets: { path: string; ref: FixedRef }[] };
export type SetStash = { path: string; ref: FixedRef; hash: string; setId?: string };
/** Intent only. Never retain a preflight fingerprint, a local change policy
 * or an executable action across dialogs. */
export interface IncompleteSwitch {
  name: string;
  targets: SetTarget[];
  setId?: string;
  restoreHash?: string;
  back?: boolean;
  bases?: { path: string; ref: BranchBase }[];
  pendingCreation?: { path: string; targetSha: string };
  /** Only a reminder to inspect Git. Never infer a stash hash from its position. */
  pendingStashPath?: string;
  adjusted?: boolean;
  saveAsSet?: boolean;
  completed: string[];
}
export interface BranchSetState {
  sets: BranchSet[];
  selectedId?: string;
  previous?: PreviousBranches;
  incomplete?: IncompleteSwitch;
  stashes: SetStash[];
}

export function currentRef(repository: Repository): FixedRef {
  const { branch, headSha, detached } = repository.snapshot;
  return detached ? { kind: 'commit', sha: headSha } : { kind: 'branch', name: branch };
}

export function sameRef(a: SetRef, b: SetRef) {
  if (a.kind === 'parent') return b.kind === 'parent';
  return a.kind === 'branch' ? b.kind === 'branch' && a.name === b.name : b.kind === 'commit' && a.sha === b.sha;
}

export function sameTargets(a: SetTarget[], b: SetTarget[]) {
  if (a.length !== b.length) return false;
  const refs = new Map(a.map(item => [item.path, item.ref]));
  if (refs.size !== a.length) return false;
  for (const { path, ref } of b) {
    const saved = refs.get(path);
    if (!saved || !sameRef(saved, ref)) return false;
    refs.delete(path);
  }
  return true;
}

export function displayRef(ref: BranchChoice, zh: boolean) {
  if (ref.kind === 'parent') return zh ? '跟随父仓提交' : 'Follow parent commit';
  if (ref.kind === 'remote') return (zh ? '跟踪 ' : 'Track ') + ref.name;
  return ref.kind === 'branch' ? ref.name : ref.sha.slice(0, 10) + ' (HEAD)';
}

export function sharedLocalBranches(repositories: Repository[]): string[] {
  const [first, ...rest] = repositories;
  if (!first || !rest.length) return [];
  const common = new Set(first.snapshot.localBranches);
  for (const repository of rest) {
    const branches = new Set(repository.snapshot.localBranches);
    for (const name of common) if (!branches.has(name)) common.delete(name);
    if (!common.size) break;
  }
  return [...common].sort((a, b) => a.localeCompare(b));
}

/** Existing branches require explicit consent per repository. An approved
 * checkout must not silently become a creation if the repository refreshes. */
export function branchCreationChoices(repositories: Repository[], name: string, refs: ReadonlyMap<string, BranchChoice>, reuse: Set<string>) {
  const existing = new Set<string>();
  const bases = new Map<string, BranchBase>();
  let requiresChoice = false;
  for (const repo of repositories) {
    const path = repo.relativePath;
    if (repo.snapshot.localBranches.includes(name)) existing.add(path);
    if (existing.has(path) !== reuse.has(path)) requiresChoice = true;
    const base = refs.get(path);
    if (!existing.has(path) && base && base.kind !== 'parent') bases.set(path, base);
  }
  return { existing, bases, requiresChoice };
}

export function moduleParents(repositories: Repository[]) {
  const parents = new Map<string, { repository: Repository; path: string; sha?: string }>();
  for (const repository of repositories) {
    for (const module of repository.snapshot.submodules ?? []) {
      parents.set(submoduleRelativePath(repository.relativePath, module.path), { repository, path: module.path, sha: module.recordedSha });
    }
  }
  return parents;
}

type TargetStatus = 'matched' | 'different' | 'missing-repository' | 'no-head' | 'missing-branch' |
  'missing-parent' | 'parent-changed' | 'staged-module' | 'occupied';
export interface TargetMatch {
  target: SetTarget;
  repository?: Repository;
  status: TargetStatus;
}
export interface BranchSetMatch {
  set: BranchSet;
  rows: TargetMatch[];
  matched: number;
  missing: number;
  full: boolean;
}

export function matchBranchSets(state: BranchSetState, repositories: Repository[]) {
  const byPath = new Map(repositories.map(repo => [repo.relativePath, repo]));
  const parents = moduleParents(repositories);
  const matches: BranchSetMatch[] = state.sets.map(set => {
    const targets = new Map(set.targets.map(item => [item.path, item]));
    const statuses = new Map<string, TargetStatus>();
    function compare({ path, ref }: SetTarget): TargetStatus {
      const repo = byPath.get(path);
      if (!repo) return 'missing-repository';
      if (!repo.snapshot.headSha) return 'no-head';
      if (ref.kind !== 'parent') {
        if (ref.kind === 'branch' && !repo.snapshot.localBranches.includes(ref.name)) return 'missing-branch';
        if (sameRef(currentRef(repo), ref)) return 'matched';
        return ref.kind === 'branch' && repo.snapshot.checkedOutBranches?.includes(ref.name) ? 'occupied' : 'different';
      }
      const parent = parents.get(path);
      const target = parent && targets.get(parent.repository.relativePath);
      if (!parent?.sha || !target) return 'missing-parent';
      if (parent.repository.snapshot.fileStatuses.some(file => file.path === parent.path && file.indexStatus !== ' ')) return 'staged-module';
      // The current gitlink is irrelevant if its parent has yet to switch.
      if (statusFor(target) !== 'matched') return 'parent-changed';
      return repo.snapshot.detached && repo.snapshot.headSha === parent.sha ? 'matched' : 'different';
    }
    function statusFor(target: SetTarget): TargetStatus {
      const existing = statuses.get(target.path);
      if (existing) return existing;
      statuses.set(target.path, 'missing-parent');
      const result = compare(target);
      statuses.set(target.path, result);
      return result;
    }
    const rows = set.targets.map(target => ({ target, repository: byPath.get(target.path), status: statusFor(target) }));
    const matched = rows.filter(row => row.status === 'matched').length;
    const missing = rows.filter(row => row.status.startsWith('missing-') || row.status === 'no-head').length;
    return { set, rows, matched, missing, full: matched === rows.length };
  });
  // Only keep a partial match as current when the user explicitly selected it.
  const selected = matches.find(item => item.set.id === state.selectedId);
  const exact = matches.filter(item => item.full).sort((a, b) => b.matched - a.matched)[0];
  return { matches, current: selected?.full ? selected : exact ?? selected };
}

export function filterBranchSets(matches: BranchSetMatch[], query: string) {
  const search = query.trim().toLocaleLowerCase();
  const includes = (text: string | undefined) => text?.toLocaleLowerCase().includes(search);
  return matches.filter(item => !search || includes(item.set.name) || item.rows.some(({ target, repository }) =>
    includes(target.path) || includes(repository?.name) ||
    (target.ref.kind === 'branch' ? includes(target.ref.name) : target.ref.kind === 'commit' && includes(target.ref.sha))))
    .sort((a, b) => Number(Boolean(b.set.pinned)) - Number(Boolean(a.set.pinned)));
}

/** Updating keeps the same scope, including intact parent-follow policies.
 * Missing entries stay visible until the user explicitly removes them. */
export function updatedTargets(set: BranchSet, repositories: Repository[]) {
  const byPath = new Map(repositories.map(repo => [repo.relativePath, repo]));
  return set.targets.map(target => {
    const repo = byPath.get(target.path);
    return !repo?.snapshot.headSha || target.ref.kind === 'parent' ? target : { ...target, ref: currentRef(repo) };
  });
}

export function saveBranchSet(state: BranchSetState, set: BranchSet, repositories: Repository[]): BranchSetState {
  const next = { ...state, sets: [set, ...state.sets.filter(item => item.id !== set.id)] };
  if (next.previous?.setId === set.id) next.previous = { ...next.previous, name: set.name };
  if (next.incomplete?.setId === set.id) {
    // A rename preserves the link. A different destination must not rewrite
    // the original targets of a partially completed switch.
    const original = state.sets.find(item => item.id === set.id);
    next.incomplete = original && sameTargets(original.targets, set.targets)
      ? { ...next.incomplete, name: set.name }
      : { ...next.incomplete, setId: undefined, saveAsSet: false };
  }
  const matches = matchBranchSets(next, repositories);
  if (matches.matches[0]?.full) next.selectedId = set.id;
  return next;
}

export function deleteBranchSet(state: BranchSetState, id: string): BranchSetState {
  const sets = state.sets.filter(set => set.id !== id);
  const previous = state.previous?.setId === id ? { targets: state.previous.targets } : state.previous;
  return {
    sets, previous, selectedId: state.selectedId === id ? undefined : state.selectedId,
    incomplete: state.incomplete?.setId === id ? { ...state.incomplete, setId: undefined, saveAsSet: false } : state.incomplete,
    stashes: state.stashes.map(stash => stash.setId === id ? { ...stash, setId: undefined } : stash),
  };
}

export function pendingForTarget(stashes: SetStash[], path: string, ref: FixedRef, setId?: string, restoreHash?: string) {
  return stashes.filter(stash => stash.path === path && sameRef(stash.ref, ref) &&
    (restoreHash ? stash.hash === restoreHash : !stash.setId || stash.setId === setId));
}

export const branchSetStorageKey = (projectId: string) => 'astragit.branch-sets.v1:' + projectId;

const isObject = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const validText = (value: unknown): value is string => typeof value === 'string' && !!value.trim() && !value.includes('\0');
const validHash = (value: unknown) => typeof value === 'string' && /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/u.test(value);
function validRef(ref: unknown, allowParent: boolean) {
  return isObject(ref) && (ref.kind === 'branch' && validText(ref.name) || ref.kind === 'commit' && validHash(ref.sha) || allowParent && ref.kind === 'parent');
}
function validTargets(value: unknown, allowParent: boolean): value is SetTarget[] {
  return Array.isArray(value) && value.length > 0 && value.every(item => isObject(item) && validText(item.path) && validRef(item.ref, allowParent)) &&
    new Set(value.map(item => item.path)).size === value.length;
}

function validIncomplete(value: unknown, previous: unknown) {
  if (!isObject(value) || !validText(value.name) || !validTargets(value.targets, true) ||
      !isObject(previous) || !validTargets(previous.targets, false) ||
      value.setId !== undefined && !validText(value.setId) ||
      value.adjusted !== undefined && typeof value.adjusted !== 'boolean' ||
      value.back !== undefined && typeof value.back !== 'boolean' ||
      value.saveAsSet !== undefined && (typeof value.saveAsSet !== 'boolean' || value.saveAsSet && !value.setId) ||
      !Array.isArray(value.completed)) return false;
  const targets = new Map(value.targets.map(item => [item.path, item.ref]));
  const origins = new Set(previous.targets.map(item => item.path));
  if (previous.targets.some(item => !targets.has(item.path)) ||
      value.pendingStashPath !== undefined && (!validText(value.pendingStashPath) || !origins.has(value.pendingStashPath)) ||
      new Set(value.completed).size !== value.completed.length || value.completed.some(path => !origins.has(path))) return false;
  if (value.back && (value.bases !== undefined || value.saveAsSet || value.targets.some(item => item.ref.kind === 'parent'))) return false;
  if (value.restoreHash !== undefined && (!validHash(value.restoreHash) || value.back || value.saveAsSet || value.setId !== undefined ||
      value.bases !== undefined || value.targets.length !== 1 || value.targets[0]?.ref.kind === 'parent')) return false;
  if (value.bases === undefined) return value.pendingCreation === undefined;
  if (!Array.isArray(value.bases) || !value.bases.length || !value.bases.every(item => isObject(item) && validText(item.path) &&
      targets.get(item.path)?.kind === 'branch' && (validRef(item.ref, false) ||
        isObject(item.ref) && item.ref.kind === 'remote' && validText(item.ref.name)))) return false;
  const paths = new Set(value.bases.map(item => item.path));
  const pending = value.pendingCreation;
  return paths.size === value.bases.length && (pending === undefined || isObject(pending) && validText(pending.path) && paths.has(pending.path) &&
    origins.has(pending.path) && !value.completed.includes(pending.path) && validHash(pending.targetSha));
}

/** No commands, absolute paths or credentials are loaded from persisted data.
 * Paths must be matched against the project's live repository list on every run. */
export function parseBranchSetState(raw: string | null): BranchSetState {
  if (raw === null) return { sets: [], stashes: [] };
  const data: unknown = JSON.parse(raw);
  if (!isObject(data) || !Array.isArray(data.sets) || !Array.isArray(data.stashes) ||
    !data.sets.every(set => isObject(set) && validText(set.id) && validText(set.name) && validTargets(set.targets, true) &&
      (set.pinned === undefined || typeof set.pinned === 'boolean')) ||
    new Set(data.sets.map(set => set.id)).size !== data.sets.length ||
    !data.stashes.every(stash => isObject(stash) && validText(stash.path) && validHash(stash.hash) && validRef(stash.ref, false) && (stash.setId === undefined || validText(stash.setId))) ||
    data.selectedId !== undefined && !validText(data.selectedId) ||
    data.incomplete !== undefined && !validIncomplete(data.incomplete, data.previous) ||
    data.previous !== undefined && (!isObject(data.previous) || !validTargets(data.previous.targets, false) ||
      data.previous.name !== undefined && !validText(data.previous.name) || data.previous.setId !== undefined && !validText(data.previous.setId))) {
    throw new Error('Invalid branch set data');
  }
  return data as unknown as BranchSetState;
}
