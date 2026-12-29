import { gitBranchNameIssue, splitGitRemoteBranch } from '@astragit/shared';
import type { ProjectGitRepositoryWorkbenchItem as Repository } from '../api/gitContracts.js';
import { currentRef, displayRef, sameRef, type BranchBase, type BranchChoice, type SetRef } from './branchSets.js';

export const choiceValue = (ref: BranchChoice) => ref.kind === 'parent' ? 'parent'
  : ref.kind + ':' + (ref.kind === 'commit' ? ref.sha : ref.name);

export function remoteLocalName(repo: Repository, name: string) {
  const branch = splitGitRemoteBranch(name, repo.snapshot.remotes)?.branch;
  return branch && branch !== 'HEAD' && !gitBranchNameIssue(branch) ? branch : undefined;
}

/** The common picker selects a name only. Picking one with missing local
 * copies leaves those rows unresolved until the user chooses their sources. */
export function uniformBranchOptions(repositories: Repository[], zh: boolean) {
  if (repositories.length < 2) return [];
  const counts = new Map<string, number>();
  for (const repo of repositories) {
    for (const name of new Set(repo.snapshot.localBranches)) counts.set(name, (counts.get(name) ?? 0) + 1);
    for (const remote of repo.snapshot.remoteBranches) {
      const name = remoteLocalName(repo, remote);
      if (name && !counts.has(name)) counts.set(name, 0);
    }
  }
  return [...counts].sort(([a, ac], [b, bc]) => bc - ac || a.localeCompare(b)).map(([name, count]) => ({
    value: name, label: name,
    group: count === repositories.length ? (zh ? '共同本地分支' : 'Common local branches') : (zh ? '需在预检中选择起点' : 'Choose sources in review'),
    badge: count === repositories.length ? undefined : (zh ? '本地 ' : 'Local ') + count + '/' + repositories.length,
  }));
}

type Choice = { ref: BranchChoice; value: string; label: string; group?: string; badge?: string; disabled?: boolean };

/** Targets are local refs. A directly selected remote becomes its matching
 * local name. A creation source can instead track a differently named ref. */
export function branchOptions(repo: Repository, zh: boolean, options: {
  mode: 'saved' | 'target' | 'base';
  targetName?: string;
  excludeTarget?: SetRef;
  parent?: boolean;
  extra?: (BranchChoice | undefined)[];
}) {
  const result: Choice[] = [];
  const add = (ref: BranchChoice, group?: string, badge?: string, disabled?: boolean) => {
    if (options.excludeTarget && ref.kind !== 'remote' && sameRef(ref, options.excludeTarget)) return;
    result.push({ ref, value: choiceValue(ref), label: displayRef(ref, zh), group, badge, disabled });
  };
  const local = new Set(repo.snapshot.localBranches);
  const remotes: { name: string; branch: string }[] = [];
  if (options.mode !== 'saved') {
    for (const name of repo.snapshot.remoteBranches) {
      const branch = remoteLocalName(repo, name);
      if (!branch || options.excludeTarget?.kind === 'branch' && options.excludeTarget.name === branch) continue;
      if (options.mode === 'base' && branch === options.targetName) {
        add({ kind: 'remote', name }, zh ? '同名远程分支' : 'Matching remote branches');
      } else remotes.push({ name, branch });
    }
  }
  if (options.parent && options.mode !== 'base') add({ kind: 'parent' });
  const current = currentRef(repo);
  const commits = new Set<string>();
  for (const ref of [current, ...options.extra ?? []]) {
    if (ref?.kind === 'commit' && ref.sha && !commits.has(ref.sha)) {
      commits.add(ref.sha);
      add(ref);
    }
  }
  for (const name of local) add({ kind: 'branch', name }, zh ? '本地分支' : 'Local branches',
    current.kind === 'branch' && current.name === name ? (zh ? '当前' : 'Current') : undefined);
  for (const { name, branch } of remotes) {
    const exists = options.mode === 'target' && local.has(branch);
    add({ kind: 'remote', name }, zh ? '签出并跟踪远程分支' : 'Check out and track remote',
      exists ? (zh ? '本地已存在' : 'Already local') : undefined, exists);
  }
  return result;
}

export function resolveBranchChoice(repo: Repository, choice: BranchChoice): { ref: SetRef; base?: BranchBase } | undefined {
  if (choice.kind !== 'remote') return { ref: choice };
  const name = remoteLocalName(repo, choice.name);
  if (!name || !repo.snapshot.remoteBranches.includes(choice.name)) return undefined;
  return { ref: { kind: 'branch', name }, base: choice };
}
