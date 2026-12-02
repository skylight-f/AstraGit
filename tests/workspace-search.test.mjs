import assert from 'node:assert/strict';
import test from 'node:test';
import { searchWorkspace, searchDestinationAvailable } from '../apps/desktop/src/renderer/features/search/workspaceSearchState.ts';

const projects = [{ id: 'project', name: '示例项目', localPath: '/code/工作区' }, { id: 'other', name: 'AstraGit', localPath: '/code/AstraGit' }];
const file = (path, indexStatus = ' ', workingTreeStatus = 'M') => ({ path, indexStatus, workingTreeStatus, category: 'modified' });
const repo = (id, relativePath, fileStatuses, conflictFiles = []) => ({ id, name: id, relativePath, snapshot: { branch: 'main', fileStatuses, conflictFiles } });
const snapshot = { projectId: 'project', projectName: '示例项目', repositories: [
  repo('root', '.', [file('apps/web/', '?', '?'), file('README.md', 'M', 'M'), file('docs/说明.md'), { ...file('src/new name.ts', 'R', ' '), originalPath: 'src/old name.ts' }]),
  repo('web', 'apps/web', [file('README.md', '?', '?'), file('conflict.txt', 'U', 'U')], ['conflict.txt']),
] };

test('project search matches names, paths, Unicode and multiple terms, ranking an exact project name first', () => {
  const candidates = [
    { id: 'path-match', name: '副本', localPath: '/archive/AstraGit' },
    { id: 'name-match', name: 'AstraGit worktree', localPath: '/worktree' },
    ...projects,
  ];
  assert.deepEqual(searchWorkspace(candidates, 'ＡＳＴＲＡＧＩＴ').map(project => project.id), ['other', 'name-match', 'path-match']);
  assert.deepEqual(searchWorkspace(projects, '示例 工作区'), [projects[0]]);
});

test('project search does not match names and paths known only to repositories or changed files', () => {
  for (const query of ['web', 'apps/web', 'README.md', 'old name', 'conflict.txt']) {
    assert.deepEqual(searchWorkspace(projects, query), []);
  }
});

test('empty search lists registered projects in the supplied order up to the result limit', () => {
  assert.deepEqual(searchWorkspace(projects, '   '), projects);
  assert.deepEqual(searchWorkspace(projects, '', 1), [projects[0]]);
  assert.deepEqual(searchWorkspace(projects, '', 0), []);
  assert.deepEqual(searchWorkspace([], ''), []);
});

test('navigation refuses stale projects, repositories, files and staging versions while retaining actual conflict targets', () => {
  const target = { kind: 'file', projectId: 'project', repositoryId: 'root', path: 'README.md', stage: 'staged' };
  assert.equal(searchDestinationAvailable(snapshot, target), true);
  assert.equal(searchDestinationAvailable(snapshot, { ...target, projectId: 'other' }), false);
  assert.equal(searchDestinationAvailable(snapshot, { ...target, repositoryId: 'removed' }), false);
  assert.equal(searchDestinationAvailable(snapshot, { ...target, path: 'removed.txt' }), false);
  const changed = { ...snapshot, repositories: [repo('root', '.', [file('README.md', ' ', 'M')])] };
  assert.equal(searchDestinationAvailable(changed, target), false);
  assert.equal(searchDestinationAvailable(snapshot, { kind: 'file', projectId: 'project', repositoryId: 'web', path: 'conflict.txt', stage: 'unstaged' }), true);
});
