import { projectAddress, type ProjectRecord, type ProjectGitWorkbenchSnapshot } from '../../api/apiClient.js';

export type WorkspaceSearchDestination =
  | { kind: 'project'; projectId: string }
  | { kind: 'repository'; projectId: string; repositoryId: string }
  | { kind: 'file'; projectId: string; repositoryId: string; path: string; stage: 'staged' | 'unstaged' };
export type GitSearchNavigation = Exclude<WorkspaceSearchDestination, { kind: 'project' }> & { requestId: number };

export function searchDestinationAvailable(snapshot: ProjectGitWorkbenchSnapshot, target: Exclude<WorkspaceSearchDestination, { kind: 'project' }>): boolean {
  if (snapshot.projectId !== target.projectId) return false;
  const repository = snapshot.repositories.find(item => item.id === target.repositoryId);
  if (!repository) return false;
  if (target.kind === 'repository') return true;
  const file = repository.snapshot.fileStatuses.find(item => item.path === target.path);
  if (!file) return false;
  const conflict = repository.snapshot.conflictFiles.includes(file.path);
  return target.stage === 'staged' ? !conflict && file.indexStatus !== ' ' && file.indexStatus !== '?' : conflict || file.workingTreeStatus !== ' ' || file.indexStatus === '?';
}

const normalized = (value: string) => value.normalize('NFKC').toLocaleLowerCase();

export function searchWorkspace(projects: readonly ProjectRecord[], query: string, limit = 40): ProjectRecord[] {
  const term = normalized(query.trim());
  const maxResults = Math.max(0, limit);
  if (!term) return projects.slice(0, maxResults);

  const tokens = term.split(/\s+/u);
  return projects.flatMap(project => {
    const name = normalized(project.name);
    const text = `${name} ${normalized(projectAddress(project))}`;
    if (!tokens.every(token => text.includes(token))) return [];
    const score = name === term ? 0 : tokens.every(token => name.includes(token)) ? 1 : 2;
    return [{ project, score }];
  }).sort((left, right) => left.score - right.score).slice(0, maxResults).map(({ project }) => project);
}
