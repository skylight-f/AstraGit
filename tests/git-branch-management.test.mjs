import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import test from 'node:test';
import { tsImport } from 'tsx/esm/api';
import { executeProjectGitAction, getProjectGitRepositorySnapshot, getProjectGitHistory } from '../packages/git-core/dist/index.js';
import { startGitServer } from '../packages/git-server/dist/index.js';
import { createFileSecretStore } from '../packages/git-server/dist/securityCore.js';
import { createDashboardClientLike } from '../apps/desktop/src/renderer/api/clientBootstrap.ts';
import { describeUserFacingError, splitGitRemoteBranch } from '../packages/shared/src/index.ts';
import { branchActionNeedsReview, reviewRemoteBranchOptions } from '../apps/desktop/src/renderer/features/git/branches/GitBranchManagementDialog.tsx';
import { branchSetStorageKey, currentRef, deleteBranchSet, matchBranchSets, parseBranchSetState, pendingForTarget, saveBranchSet } from '../apps/desktop/src/renderer/features/git/branches/branchSets.ts';
import { planBranchSwitch, recordOrigin, resumeBranchSwitch, reviseSwitch, runBranchSwitch, samePlan, startSwitchAttempt } from '../apps/desktop/src/renderer/features/git/branches/branchSetPlan.ts';
import { branchOptions, resolveBranchChoice, uniformBranchOptions } from '../apps/desktop/src/renderer/features/git/branches/branchSetChoices.ts';

// Render the real desktop controls against the same native repository results.
const desktop = createRequire(new URL('../apps/desktop/package.json', import.meta.url));
const importView = name => tsImport('../apps/desktop/src/renderer/features/git/branches/' + name + '.tsx',
  { parentURL: import.meta.url, tsconfig: desktop.resolve('./tsconfig.json') });
const { createElement } = desktop('react');
const { renderToStaticMarkup } = desktop('react-dom/server');
const render = (component, props) => renderToStaticMarkup(createElement(component, props));

test('batch remote deletion binds each selectable branch to its own reviewed commit and push destinations', () => {
  const remotes = ['team', 'team/mirror', 'unconfigured'];
  const first = 'team/feature/fix';
  const second = 'team/mirror/feature/fix';
  const heads = { [first]: '1'.repeat(40), [second]: '2'.repeat(40), 'unconfigured/main': '3'.repeat(40) };
  const details = [
    { name: 'team', pushFingerprint: 'a'.repeat(64), pushUrls: ['team.git'] },
    { name: 'team/mirror', pushFingerprint: 'b'.repeat(64), pushUrls: ['primary.git', 'mirror.git'] },
    { name: 'unconfigured', pushUrls: [] },
  ];
  const options = reviewRemoteBranchOptions({ remotes, remoteDetails: details, remoteBranchHeads: heads,
    remoteBranches: [first, second, 'team/missing-head', 'unconfigured/main'] });
  assert.deepEqual([...options.keys()], [first, second]);
  for (const [index, ref] of [first, second].entries()) {
    assert.deepEqual(options.get(ref), { name: ref, pushUrls: details[index].pushUrls, action: {
      type: 'delete_remote_branch', remote: remotes[index], branchName: 'feature/fix',
      expectedTargetHeadSha: heads[ref], expectedRemotePushFingerprint: details[index].pushFingerprint,
    } });
  }
});

const exec = promisify(execFile);
const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', LC_ALL: 'C' };
const git = async (cwd, ...args) => (await exec('git', args, { cwd, env })).stdout.trim();
async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'astragit-branches-')); const cwd = join(root, 'local'); await mkdir(cwd);
  const cleanup = []; t.after(async () => { for (const close of cleanup) await close(); await rm(root, { recursive: true, force: true }); });
  await git(cwd, 'init', '--initial-branch=main'); await git(cwd, 'config', 'user.name', 'Branch Test'); await git(cwd, 'config', 'user.email', 'branch@astragit.invalid'); await git(cwd, 'config', 'commit.gpgsign', 'false');
  await writeFile(join(cwd, 'file.txt'), 'base\n'); await git(cwd, 'add', '.'); await git(cwd, 'commit', '-m', 'base');
  const remote = join(root, 'remote.git'); await git(root, 'clone', '--bare', cwd, remote); await git(remote, 'config', 'core.hooksPath', join(remote, 'hooks'));
  await git(cwd, 'remote', 'add', 'origin', remote); await git(cwd, 'fetch', 'origin'); await git(cwd, 'branch', '--set-upstream-to=origin/main', 'main');
  const snapshot = () => getProjectGitRepositorySnapshot(cwd);
  const run = (action, signal) => executeProjectGitAction(cwd, action, signal, env);
  return { root, cwd, remote, cleanup, snapshot, run };
}
async function unmerged(f, name = 'feature/remove') {
  await git(f.cwd, 'switch', '-c', name); await writeFile(join(f.cwd, 'feature.txt'), name + '\n'); await git(f.cwd, 'add', '.'); await git(f.cwd, 'commit', '-m', name); await git(f.cwd, 'switch', 'main'); return name;
}
async function remoteBranch(f, name = 'remove-me') {
  await git(f.cwd, 'push', 'origin', `HEAD:refs/heads/${name}`); await git(f.cwd, 'fetch', 'origin'); return name;
}
async function remoteDelete(f, branchName, remote = 'origin') {
  const snapshot = await f.snapshot();
  return { type: 'delete_remote_branch', remote, branchName, expectedTargetHeadSha: snapshot.remoteBranchHeads[`${remote}/${branchName}`], expectedRemotePushFingerprint: snapshot.remoteDetails.find(item => item.name === remote).pushFingerprint };
}
async function upstream(f, branchName, upstreamRef) {
  const snapshot = await f.snapshot(); return { type: 'set_upstream', branchName, upstreamRef, expectedUpstreamRef: snapshot.branchUpstreamRefs[branchName] || null, expectedTargetHeadSha: snapshot.localBranchHeads[branchName] };
}
async function until(read, done) {
  for (let index = 0; index < 150; index += 1) { const value = await read(); if (done(value)) return value; await new Promise(resolve => setTimeout(resolve, 20)); }
  throw new Error('Timed out waiting for branch-operation evidence');
}

test('normal deletion explains unmerged commits; explicit reviewed force deletion keeps working files and other refs', async t => {
  const f = await fixture(t); const branchName = await unmerged(f); const snapshot = await f.snapshot();
  await writeFile(join(f.cwd, 'file.txt'), 'unstaged\n'); await writeFile(join(f.cwd, 'untracked.txt'), 'untracked\n');
  const action = { type: 'delete_branch', branchName, expectedTargetHeadSha: snapshot.localBranchHeads[branchName] };
  await assert.rejects(() => f.run(action), error => { assert.equal(error.code, 'ASTRAGIT_GIT_BRANCH_NOT_MERGED', error.details); assert.equal(error.operationStatus, 'failed_before_write'); assert.match(describeUserFacingError(error).message, /强制删除/u); return true; });
  await f.run({ ...action, force: true });
  await assert.rejects(() => git(f.cwd, 'show-ref', '--verify', `refs/heads/${branchName}`));
  assert.equal(await git(f.cwd, 'rev-parse', 'HEAD'), snapshot.headSha); assert.equal(await readFile(join(f.cwd, 'file.txt'), 'utf8'), 'unstaged\n'); assert.equal(await readFile(join(f.cwd, 'untracked.txt'), 'utf8'), 'untracked\n');
  assert.equal(await git(f.remote, 'rev-parse', 'refs/heads/main'), snapshot.headSha);
});

test('force deletion still refuses current branches and branches checked out in another worktree', async t => {
  const f = await fixture(t); const branchName = await unmerged(f); const worktree = join(f.root, 'other-worktree'); await git(f.cwd, 'worktree', 'add', worktree, branchName);
  const snapshot = await f.snapshot(); assert.ok(snapshot.checkedOutBranches.includes(branchName));
  for (const branch of ['main', branchName]) await assert.rejects(() => f.run({ type: 'delete_branch', branchName: branch, force: true, expectedTargetHeadSha: snapshot.localBranchHeads[branch] }), error => error.code === 'ASTRAGIT_GIT_BRANCH_IN_USE' && error.operationStatus === 'failed_before_write');
  assert.equal(await git(worktree, 'branch', '--show-current'), branchName); assert.equal(await git(f.cwd, 'show-ref', '--verify', '--hash', `refs/heads/${branchName}`), snapshot.localBranchHeads[branchName]);
});

test('deletion rejects an unreviewed force request and branches moved after confirmation', async t => {
  const f = await fixture(t); const branchName = await unmerged(f); const snapshot = await f.snapshot();
  await assert.rejects(() => f.run({ type: 'delete_branch', branchName, force: true }), error => error.code === 'ASTRAGIT_GIT_BRANCH_REVIEW_CHANGED');
  await git(f.cwd, 'branch', '-f', branchName, 'main');
  await assert.rejects(() => f.run({ type: 'delete_branch', branchName, force: true, expectedTargetHeadSha: snapshot.localBranchHeads[branchName] }), error => error.code === 'ASTRAGIT_GIT_BRANCH_REVIEW_CHANGED');
  assert.equal(await git(f.cwd, 'rev-parse', `refs/heads/${branchName}`), snapshot.headSha);
});

test('tracking can move between remote and local upstreams and be cleared without altering source files', async t => {
  const f = await fixture(t); await git(f.cwd, 'branch', 'local-upstream'); await remoteBranch(f, 'other'); await writeFile(join(f.cwd, 'file.txt'), 'keep dirty\n');
  await f.run(await upstream(f, 'main', 'refs/remotes/origin/other')); assert.equal(await git(f.cwd, 'config', 'branch.main.remote'), 'origin'); assert.equal(await git(f.cwd, 'config', 'branch.main.merge'), 'refs/heads/other');
  await f.run(await upstream(f, 'main', 'refs/heads/local-upstream')); assert.equal(await git(f.cwd, 'config', 'branch.main.remote'), '.'); assert.equal((await f.snapshot()).branchUpstreamRefs.main, 'refs/heads/local-upstream');
  await f.run(await upstream(f, 'main', null)); assert.equal((await f.snapshot()).branchUpstreamRefs.main, '');
  await assert.rejects(() => git(f.cwd, 'config', '--get', 'branch.main.remote')); assert.equal(await readFile(join(f.cwd, 'file.txt'), 'utf8'), 'keep dirty\n');
});

test('tracking rejects stale relations, self upstreams and nonbranch revisions', async t => {
  const f = await fixture(t); await git(f.cwd, 'branch', 'base'); const action = await upstream(f, 'main', null); await git(f.cwd, 'branch', '--set-upstream-to=base', 'main');
  await assert.rejects(() => f.run(action), error => error.code === 'ASTRAGIT_GIT_BRANCH_REVIEW_CHANGED');
  const self = await upstream(f, 'main', 'refs/heads/main'); const invalid = await upstream(f, 'main', 'HEAD');
  await assert.rejects(() => f.run(self), error => error.code === 'ASTRAGIT_GIT_UPSTREAM_SELF');
  await assert.rejects(() => f.run(invalid), error => error.code === 'ASTRAGIT_GIT_UPSTREAM_INVALID');
  assert.equal((await f.snapshot()).branchUpstreamRefs.main, 'refs/heads/base');
});

test('remote deletion removes the reviewed server branch while keeping the local branch and source contents', async t => {
  const f = await fixture(t); const branchName = await remoteBranch(f); await git(f.cwd, 'branch', branchName); const snapshot = await f.snapshot();
  await f.run(await remoteDelete(f, branchName)); await assert.rejects(() => git(f.remote, 'show-ref', '--verify', `refs/heads/${branchName}`));
  assert.equal(await git(f.cwd, 'rev-parse', `refs/heads/${branchName}`), snapshot.headSha); assert.equal(await readFile(join(f.cwd, 'file.txt'), 'utf8'), 'base\n'); assert.ok(!(await f.snapshot()).remoteBranches.includes(`origin/${branchName}`));
});

test('remote deletion uses a lease and cannot delete new server commits missing from the reviewed tracking ref', async t => {
  const f = await fixture(t); const branchName = await remoteBranch(f); const action = await remoteDelete(f, branchName);
  // A second checkout represents another contributor. Pushing by URL from f.cwd can
  // also refresh its matching remote-tracking ref on newer Git versions.
  const other = join(f.root, 'other-contributor'); await git(f.root, 'clone', '--branch', branchName, f.remote, other);
  await git(other, 'config', 'user.name', 'Other Contributor'); await git(other, 'config', 'user.email', 'other@astragit.invalid'); await git(other, 'config', 'commit.gpgsign', 'false');
  await writeFile(join(other, 'file.txt'), 'new server commit\n'); await git(other, 'add', '.'); await git(other, 'commit', '-m', 'new commit'); const latest = await git(other, 'rev-parse', 'HEAD'); await git(other, 'push', 'origin', branchName);
  assert.notEqual(latest, action.expectedTargetHeadSha);
  assert.equal(await git(f.cwd, 'rev-parse', `refs/remotes/origin/${branchName}`), action.expectedTargetHeadSha);
  await assert.rejects(() => f.run(action), error => error.code === 'ASTRAGIT_GIT_REMOTE_BRANCH_CHANGED' && error.operationStatus === 'failed_before_write');
  assert.equal(await git(f.remote, 'rev-parse', `refs/heads/${branchName}`), latest); assert.equal(await git(f.cwd, 'rev-parse', `refs/remotes/origin/${branchName}`), action.expectedTargetHeadSha);
});

test('a changed push destination blocks remote deletion before contacting either repository', async t => {
  const f = await fixture(t); const branchName = await remoteBranch(f); const action = await remoteDelete(f, branchName); const other = join(f.root, 'other.git'); await git(f.root, 'clone', '--bare', f.remote, other);
  await git(f.cwd, 'remote', 'set-url', '--push', 'origin', other);
  await assert.rejects(() => f.run(action), error => error.code === 'ASTRAGIT_GIT_REMOTE_TARGET_CHANGED' && error.operationStatus === 'failed_before_write');
  assert.equal(await git(f.remote, 'rev-parse', `refs/heads/${branchName}`), action.expectedTargetHeadSha); assert.equal(await git(other, 'rev-parse', `refs/heads/${branchName}`), action.expectedTargetHeadSha);
});

test('server hook deletion rejection has a specific explanation and retains the remote ref', async t => {
  const f = await fixture(t); const branchName = await remoteBranch(f); const action = await remoteDelete(f, branchName);
  await writeFile(join(f.remote, 'hooks/pre-receive'), '#!/bin/sh\necho "Protected branch: deletion denied" >&2\nexit 1\n', { mode: 0o755 });
  await assert.rejects(() => f.run(action), error => { assert.equal(error.code, 'ASTRAGIT_GIT_REMOTE_DELETE_REJECTED'); assert.match(describeUserFacingError(error).message, /服务器拒绝删除/u); assert.match(error.details, /Protected branch/u); return true; });
  assert.equal(await git(f.remote, 'rev-parse', `refs/heads/${branchName}`), action.expectedTargetHeadSha);
});

test('partial deletion across multiple push URLs is unconfirmed and requires review instead of a blind retry', async t => {
  const f = await fixture(t); const branchName = await remoteBranch(f); const second = join(f.root, 'second.git'); await git(f.root, 'clone', '--bare', f.remote, second);
  await writeFile(join(f.cwd, 'file.txt'), 'second only\n'); await git(f.cwd, 'add', '.'); await git(f.cwd, 'commit', '-m', 'second server'); const latest = await git(f.cwd, 'rev-parse', 'HEAD'); await git(f.cwd, 'push', second, `HEAD:refs/heads/${branchName}`);
  await git(f.cwd, 'remote', 'set-url', '--add', '--push', 'origin', f.remote); await git(f.cwd, 'remote', 'set-url', '--add', '--push', 'origin', second);
  const action = await remoteDelete(f, branchName);
  await assert.rejects(() => f.run(action), error => { assert.equal(error.code, 'ASTRAGIT_GIT_REMOTE_DELETE_OUTCOME_UNKNOWN'); assert.equal(describeUserFacingError(error).outcomeUnconfirmed, true); assert.equal(branchActionNeedsReview(error), true); return true; });
  await assert.rejects(() => git(f.remote, 'show-ref', '--verify', `refs/heads/${branchName}`)); assert.equal(await git(second, 'rev-parse', `refs/heads/${branchName}`), latest);
});

test('canonical branch snapshots distinguish tags, retain real HEAD-suffixed branches and parse slash remote names', async t => {
  const f = await fixture(t); await git(f.cwd, 'tag', 'main'); await git(f.cwd, 'remote', 'add', 'team/origin', f.remote); await git(f.cwd, 'fetch', 'team/origin'); await remoteBranch(f, 'feature/HEAD');
  await git(f.cwd, 'symbolic-ref', 'refs/heads/local-alias', 'refs/heads/main'); await git(f.cwd, 'symbolic-ref', 'refs/remotes/origin/remote-alias', 'refs/remotes/origin/main'); await git(f.cwd, 'remote', 'set-head', 'origin', 'main');
  const snapshot = await f.snapshot(); assert.ok(snapshot.localBranches.includes('main')); assert.ok(snapshot.localBranchHeads.main); assert.ok(snapshot.remoteBranches.includes('origin/feature/HEAD'));
  assert.ok(snapshot.localBranches.includes('local-alias')); assert.equal(snapshot.localBranchHeads['local-alias'], snapshot.localBranchHeads.main); assert.ok(snapshot.remoteBranches.includes('origin/remote-alias')); assert.ok(!snapshot.remoteBranches.includes('origin/HEAD'));
  assert.deepEqual(splitGitRemoteBranch('team/origin/main', ['team', 'team/origin']), { remote: 'team/origin', branch: 'main' });
  await f.run(await upstream(f, 'main', 'refs/remotes/team/origin/main'));
  assert.equal(await git(f.cwd, 'config', 'branch.main.remote'), 'team/origin');
  const tracked = await f.snapshot();
  assert.equal(tracked.branchUpstreamRefs.main, 'refs/remotes/team/origin/main');
  assert.deepEqual(tracked.branchRemoteUpstreams.main, { remote: 'team/origin', branch: 'main' });
  await git(f.cwd, 'branch', '--track', 'local-feature', 'origin/feature/HEAD');
  await git(f.cwd, 'remote', 'add', 'mirror', f.remote);
  await git(f.cwd, 'config', 'remote.mirror.fetch', '+refs/heads/*:refs/remotes/mirror/mapped/*');
  await git(f.cwd, 'fetch', 'mirror');
  await git(f.cwd, 'branch', '--track', 'local-mapped', 'mirror/mapped/main');
  const snapshotWithAliases = await f.snapshot();
  assert.deepEqual(snapshotWithAliases.branchRemoteUpstreams['local-feature'], { remote: 'origin', branch: 'feature/HEAD' });
  assert.equal(snapshotWithAliases.branchUpstreamRefs['local-mapped'], 'refs/remotes/mirror/mapped/main');
  assert.equal(snapshotWithAliases.branchRemoteUpstreams['local-mapped'], undefined);
});

test('branch merges select the branch instead of its same-named tag and tracking checkout uses an explicit remote ref', async t => {
  const f = await fixture(t); const branchName = await unmerged(f, 'feature/shadowed'); const target = await git(f.cwd, 'rev-parse', `refs/heads/${branchName}`); await git(f.cwd, 'tag', branchName);
  assert.equal((await getProjectGitHistory(f.cwd, 0, `refs/heads/${branchName}`)).commits[0].hash, target); assert.notEqual((await getProjectGitHistory(f.cwd, 0, `refs/tags/${branchName}`)).commits[0].hash, target);
  await git(f.cwd, 'branch', `refs/heads/${branchName}`);
  await f.run({ type: 'merge', branchName: `refs/heads/${branchName}` }); assert.equal(await git(f.cwd, 'rev-parse', 'HEAD'), target);
  await git(f.cwd, 'reset', '--hard', `refs/tags/${branchName}`);
  await f.run({ type: 'merge', branchName }); assert.equal(await git(f.cwd, 'rev-parse', 'HEAD'), target);
  await git(f.cwd, 'tag', 'origin/main');
  await f.run({ type: 'create_branch', branchName: 'tracked-exact', baseRef: 'refs/remotes/origin/main', trackRemote: true });
  assert.equal(await git(f.cwd, 'rev-parse', 'HEAD'), await git(f.remote, 'rev-parse', 'refs/heads/main')); assert.equal(await git(f.cwd, 'config', 'branch.tracked-exact.merge'), 'refs/heads/main');
});

test('HTTP branch operations use selected repository guards and retain independent operation history', async t => {
  const f = await fixture(t); const data = join(f.root, 'data'); const server = await startGitServer({ dataDirectory: data, projectRoot: f.root, apiToken: 'branch-test', secretStore: createFileSecretStore(join(data, 'secrets.json')), codexNativeEnabled: false }); f.cleanup.push(() => server.close());
  await git(f.cwd, 'branch', 'merged-one'); await git(f.cwd, 'branch', 'merged-two');
  const client = createDashboardClientLike({ baseUrl: server.baseUrl, apiToken: server.apiToken }); const project = await client.createProject({ name: 'Branches', localPath: f.cwd }); const repository = (await client.loadProjectGitWorkbench(project.id)).repositories[0];
  for (const branchName of ['merged-one', 'merged-two']) assert.equal((await client.executeProjectGitAction(project.id, repository.id, { type: 'delete_branch', branchName, expectedTargetHeadSha: repository.snapshot.localBranchHeads[branchName] })).result.outcome, 'completed');
  const records = await client.loadProjectGitOperations(project.id); assert.equal(records.items.filter(item => item.action === 'delete_branch' && item.status === 'completed').length, 2);
  await assert.rejects(() => client.executeProjectGitAction(project.id, repository.id, { type: 'delete_remote_branch', remote: 'origin', branchName: 'main' })); assert.equal(await git(f.remote, 'rev-parse', 'refs/heads/main'), repository.snapshot.headSha);
});

test('branch sets repair a missing target through a reviewed local base or an exact fetched upstream without implicitly fetching', async t => {
  const { BranchSetAdjustment } = await importView('BranchSetAdjustment');
  const { BranchSetEditor, editReviewedSelection } = await importView('BranchSetEditor');
  const f = await fixture(t);
  const name = await remoteBranch(f, 'feature/组合');
  await git(f.cwd, 'remote', 'add', 'team/mirror', f.remote);
  await git(f.cwd, 'fetch', 'team/mirror');
  await git(f.cwd, 'remote', 'set-head', 'origin', 'main');
  const data = join(f.root, 'data');
  const server = await startGitServer({ dataDirectory: data, projectRoot: f.root, apiToken: 'branch-test', secretStore: createFileSecretStore(join(data, 'secrets.json')), codexNativeEnabled: false });
  f.cleanup.push(() => server.close());
  const client = createDashboardClientLike({ baseUrl: server.baseUrl, apiToken: server.apiToken });
  const project = await client.createProject({ name: 'Tracking', localPath: f.cwd });
  const repositories = (await client.loadProjectGitWorkbench(project.id)).repositories;
  const repo = repositories[0];
  const preview = (item, action) => client.previewRepositoryGitBranchSwitch(project.id, item.id, action);
  const execute = action => client.executeProjectGitAction(project.id, repo.id, action);
  const plan = request => planBranchSwitch(request, repositories, preview, false);
  const targets = [{ path: '.', ref: { kind: 'branch', name } }];
  const request = { targets, name: 'Feature', setId: 'feature' };
  const [missing] = await plan(request);
  assert.equal(missing.errorCode, 'ASTRAGIT_GIT_BRANCH_NOT_FOUND');
  const blocked = { ...request, targets: [{ path: '.', ref: { kind: 'branch', name: 'main/task' } }] };
  const [conflict] = await plan(blocked);
  assert.equal(conflict.errorCode, 'ASTRAGIT_GIT_BRANCH_NAME_CONFLICT');
  const [cannotCreate] = await plan({ ...blocked, create: { bases: new Map([['.', currentRef(repo)]]) } });
  assert.equal(cannotCreate.errorCode, conflict.errorCode);
  assert.equal(cannotCreate.existing, undefined);
  for (const zh of [true, false]) {
    const adjust = render(BranchSetAdjustment, { row: cannotCreate, zh, expanded: true, base: currentRef(repo) });
    assert.ok(adjust.includes(zh ? '更换目标分支' : 'Change target'));
    assert.doesNotMatch(adjust, /Change source|更换起点|Create missing branch|补建分支|Use existing branch|确认使用已有分支/u);
    const panel = render(BranchSetAdjustment, { row: missing, zh, expanded: true });
    assert.ok(panel.includes(zh ? '补建分支' : 'Create missing branch'));
    assert.ok(panel.includes(zh ? '更换目标分支' : 'Change target'));
    assert.doesNotMatch(panel, /Use existing branch|确认使用已有分支/u);
    const editor = render(BranchSetEditor, { request: { type: 'edit', quick: true }, repositories, sets: [], zh });
    assert.ok(editor.includes(zh ? '多仓切换分支' : 'Switch branches across repositories'));
    assert.ok(editor.includes(zh ? '预览切换' : 'Review switch'));
  }
  const bases = branchOptions(repo, false, { mode: 'base', targetName: name });
  assert.deepEqual(bases.slice(0, 2).map(item => item.ref.name).sort(), ['origin/' + name, 'team/mirror/' + name]);
  const remote = { kind: 'remote', name: 'team/mirror/' + name };
  assert.deepEqual(resolveBranchChoice(repo, remote), { ref: targets[0].ref, base: remote });
  const alternatives = branchOptions(repo, true, { mode: 'target', excludeTarget: targets[0].ref });
  assert.ok(alternatives.some(item => item.ref.name === 'main'));
  assert.ok(!alternatives.some(item => item.ref.name === remote.name || item.ref.name === 'origin/' + name));
  const repair = base => reviseSwitch(request, missing, { kind: 'source', base }, new Set());
  const local = repair(currentRef(repo));
  const tracked = repair(remote);
  const draft = { name: '', save: true, checked: new Set(['.']), refs: new Map([['.', currentRef(repo)]]), branch: name };
  const uniform = editReviewedSelection({ type: 'create', draft }, tracked, repositories);
  assert.equal(uniform.type, 'create');
  assert.deepEqual(uniform.draft.refs.get('.'), remote);
  const mixed = editReviewedSelection({ type: 'create', draft: { ...draft, branch: 'feature/initial' } },
    { ...tracked, save: { id: 'mix', name: 'Feature', targets } }, repositories);
  assert.equal(mixed.quick, true);
  assert.equal(mixed.draft.name, 'Feature');
  assert.deepEqual(mixed.draft.refs.get('.'), targets[0].ref);
  assert.deepEqual(mixed.draft.details.get('.').base, remote);
  assert.deepEqual(draft.refs.get('.'), currentRef(repo));
  for (const zh of [true, false]) {
    const restored = render(BranchSetEditor, { request: mixed, repositories, sets: [], zh });
    assert.ok(restored.includes((zh ? '将新建 · 跟踪 ' : 'Create · Track ') + remote.name));
    assert.doesNotMatch(restored, /待补建|choose source/u);
  }
  const [fromLocal] = await plan(local);
  const [fromRemote] = await plan(tracked);
  const [fromOrigin] = await plan(repair({ kind: 'remote', name: 'origin/' + name }));
  assert.equal(fromLocal.action.baseRef, 'refs/heads/main');
  assert.equal(fromRemote.action.trackRemote, true);
  assert.equal(fromRemote.preview?.upstreamRef, 'refs/remotes/team/mirror/' + name, fromRemote.error);
  assert.equal(fromLocal.preview.targetSha, fromRemote.preview.targetSha);
  assert.equal(samePlan([fromOrigin], [fromRemote]), false);
  assert.equal(samePlan([fromLocal], [fromRemote]), false);
  for (const baseRef of ['refs/heads/main', 'origin/main', 'refs/remotes/origin/HEAD', 'refs/remotes/unknown/main']) {
    await assert.rejects(() => preview(repo, { ...fromRemote.action, baseRef }), error => error.error === 'ASTRAGIT_GIT_SWITCH_REMOTE_MISSING');
  }
  assert.deepEqual((await client.loadProjectGitOperations(project.id)).items, []);
  await assert.rejects(() => execute({ ...fromRemote.action, expectedSwitchFingerprint: fromOrigin.preview.fingerprint }),
    error => error.error === 'ASTRAGIT_GIT_SWITCH_CHANGED');
  assert.equal((await f.snapshot()).localBranches.includes(name), false);
  let state = { sets: [{ ...request, id: request.setId }], stashes: [] };
  // A stale plan is rejected before even recording the return point.
  assert.equal(await runBranchSwitch(tracked, [fromLocal], state, startSwitchAttempt(), {
    zh: false, strategy: 'stash', stopped: () => false, report: () => {},
    save: () => assert.fail('stale source must not be checkpointed'), execute: () => assert.fail('stale source must not execute'),
  }), false);
  let checkpoint;
  assert.equal(await runBranchSwitch(tracked, [fromRemote], state, startSwitchAttempt(), {
    zh: false, strategy: 'stash', stopped: () => false, report: () => {},
    save: next => { state = parseBranchSetState(JSON.stringify(next)); checkpoint ??= state; return true; },
    execute: async (_, action) => {
      const response = await execute(action);
      return { outcome: response.result.outcome, response };
    },
  }), true);
  const after = await f.snapshot();
  assert.equal(after.branch, name);
  assert.equal(after.branchUpstreamRefs[name], fromRemote.action.baseRef);
  assert.deepEqual(state.sets[0].targets, targets);
  assert.equal(state.incomplete, undefined);
  assert.equal(checkpoint.incomplete.pendingCreation.targetSha, after.headSha);
  const resumed = resumeBranchSwitch(checkpoint);
  const [uncertain] = await plan(resumed);
  assert.equal(uncertain.preview, undefined);
  assert.equal(uncertain.existing.upstreamRef, fromRemote.action.baseRef);
  const review = render(BranchSetAdjustment, { row: uncertain, zh: true, base: remote, expectedSha: checkpoint.incomplete.pendingCreation.targetSha });
  assert.match(review, /确认使用已有分支/u);
  assert.ok(review.includes(remote.name));
  assert.ok(review.includes(after.headSha.slice(0, 10)));
  const adopted = reviseSwitch(resumed, uncertain, { kind: 'reuse' }, new Set());
  const reused = editReviewedSelection(mixed, adopted, repositories);
  assert.equal(reused.draft.details.get('.').base, undefined);
  assert.deepEqual(reused.draft.details.get('.').existing, { targetSha: after.headSha, upstreamRef: fromRemote.action.baseRef });
  const [already] = await plan(adopted);
  assert.equal(already.preview.unchanged, true);
  await git(f.cwd, 'branch', '--unset-upstream');
  const [changed] = await plan(adopted);
  assert.equal(changed.preview, undefined);
  assert.equal(changed.existing.targetSha, after.headSha);
  assert.equal(changed.existing.upstreamRef, undefined);
  assert.ok(uniformBranchOptions([repo, { ...repo, snapshot: after }], true).some(option => option.value === name && option.badge === '本地 1/2'));
  // Moving or dropping a remote ref after review must fail before stashing.
  await git(f.cwd, 'commit', '--allow-empty', '-m', 'local progress');
  await writeFile(join(f.cwd, 'file.txt'), 'local change\n');
  const another = { ...fromRemote.action, branchName: 'follow-later' };
  const reviewed = await preview(repo, another);
  const guarded = { ...another, expectedSwitchFingerprint: reviewed.fingerprint, stashBeforeCheckout: true };
  await git(f.cwd, 'update-ref', another.baseRef, 'HEAD');
  await assert.rejects(() => execute(guarded), error => error.error === 'ASTRAGIT_GIT_SWITCH_CHANGED' && error.operationStatus === 'failed_before_write');
  await git(f.cwd, 'update-ref', '-d', another.baseRef);
  await assert.rejects(() => execute(guarded), error => error.error === 'ASTRAGIT_GIT_SWITCH_REMOTE_MISSING' && error.operationStatus === 'failed_before_write');
  await assert.rejects(() => preview(repo, { ...another, trackRemote: false, baseRef: 'refs/heads/missing' }),
    error => error.error === 'ASTRAGIT_GIT_SWITCH_BASE_MISSING');
  const final = await f.snapshot();
  assert.equal(final.branch, name);
  assert.equal(final.localBranches.includes(another.branchName), false);
  assert.deepEqual(final.stashes, []);
  assert.equal(await readFile(join(f.cwd, 'file.txt'), 'utf8'), 'local change\n');
});

test('branch sets preview via the read-only route, reject stale writes and return to the original branch with staged changes intact', async t => {
  const f = await fixture(t);
  await git(f.cwd, 'switch', '-c', 'overlap');
  await writeFile(join(f.cwd, 'file.txt'), 'target version\n');
  await git(f.cwd, 'commit', '-am', 'change the same file');
  await git(f.cwd, 'switch', 'main');
  const data = join(f.root, 'data');
  const server = await startGitServer({ dataDirectory: data, projectRoot: f.root, apiToken: 'branch-test', secretStore: createFileSecretStore(join(data, 'secrets.json')), codexNativeEnabled: false });
  f.cleanup.push(() => server.close());
  const client = createDashboardClientLike({ baseUrl: server.baseUrl, apiToken: server.apiToken });
  const project = await client.createProject({ name: 'Branches', localPath: f.cwd });
  const repositories = (await client.loadProjectGitWorkbench(project.id)).repositories;
  const repo = repositories[0];
  const preview = (item, action) => client.previewRepositoryGitBranchSwitch(project.id, item.id, action);
  const execute = action => client.executeProjectGitAction(project.id, repo.id, action);
  const ref = currentRef(repo);
  const set = { id: 'one', name: 'Initial', targets: [{ path: '.', ref }] };
  const state = saveBranchSet(parseBranchSetState(null), set, repositories);
  assert.notEqual(branchSetStorageKey(project.id), branchSetStorageKey('another'));
  assert.deepEqual(parseBranchSetState(JSON.stringify(state)), state);
  assert.throws(() => parseBranchSetState(JSON.stringify({ ...state, sets: [{ ...set, targets: [...set.targets, ...set.targets] }] })));
  assert.equal(matchBranchSets(state, repositories).current.full, true);
  assert.equal(matchBranchSets(state, []).current.missing, 1);
  const create = { targets: [{ path: '.', ref: { kind: 'branch', name: 'feature/组合' } }], create: { bases: new Map([['.', ref]]) } };
  const plan = () => planBranchSwitch(create, repositories, preview, true);
  const initial = await plan();
  assert.ok(initial[0].preview?.fingerprint, initial[0].error);
  await assert.rejects(() => preview(repo, { type: 'merge', branchName: 'main' }), error => error.error === 'ASTRAGIT_ACTION_INVALID');
  await assert.rejects(() => preview(repo, { type: 'checkout', branchName: 'missing' }), error => error.error === 'ASTRAGIT_GIT_BRANCH_NOT_FOUND');
  assert.deepEqual((await client.loadProjectGitOperations(project.id)).items, []);
  assert.equal((await f.snapshot()).localBranches.includes('feature/组合'), false);
  const run = row => execute({ ...row.action, expectedSwitchFingerprint: row.preview.fingerprint, stashBeforeCheckout: true });
  await writeFile(join(f.cwd, 'file.txt'), 'staged\n');
  await git(f.cwd, 'add', 'file.txt');
  await writeFile(join(f.cwd, 'file.txt'), 'unstaged\n');
  const fresh = await plan();
  const checkout = { type: 'checkout', branchName: 'overlap' };
  const index = await readFile(join(f.cwd, '.git/index'));
  const risk = await preview(repo, checkout);
  assert.deepEqual(risk.overlappingFiles, ['file.txt']);
  assert.deepEqual(fresh[0].preview.overlappingFiles, []);
  assert.deepEqual(await readFile(join(f.cwd, '.git/index')), index);
  await assert.rejects(() => execute({ ...checkout, expectedSwitchFingerprint: risk.fingerprint, stashBeforeCheckout: false }),
    error => error.error === 'ASTRAGIT_GIT_CHECKOUT_BLOCKED');
  assert.equal(await git(f.cwd, 'branch', '--show-current'), 'main');
  assert.equal(await git(f.cwd, 'show', ':file.txt'), 'staged');
  assert.equal(await readFile(join(f.cwd, 'file.txt'), 'utf8'), 'unstaged\n');
  assert.equal(samePlan(initial, fresh), false);
  assert.equal(samePlan(fresh, await plan()), true);
  await assert.rejects(() => run(initial[0]), error => error.error === 'ASTRAGIT_GIT_SWITCH_CHANGED');
  assert.equal((await f.snapshot()).stashes.length, 0);
  const switched = await run(fresh[0]);
  assert.equal(switched.result.branch, 'feature/组合');
  assert.equal(switched.snapshot.clean, true);
  const previous = recordOrigin({ targets: [] }, fresh[0]);
  assert.equal(recordOrigin(previous, fresh[0]), previous);
  assert.deepEqual(previous.targets, set.targets);
  const hash = switched.result.savedStash;
  const record = { setId: set.id, path: '.', ref, hash };
  const restoreRequest = { ...previous, name: 'main', restoreHash: hash };
  const returning = await planBranchSwitch(restoreRequest, repositories, preview, true);
  let checkpoint;
  assert.equal(await runBranchSwitch(restoreRequest, returning, { ...state, stashes: [record] }, startSwitchAttempt(), {
    zh: true, strategy: 'stash', stopped: () => false, report: () => {},
    save: next => {
      if (next.incomplete) checkpoint = parseBranchSetState(JSON.stringify(next));
      return true;
    },
    execute: async (_, action) => {
      const response = await execute(action);
      return { outcome: response.result.outcome, response };
    },
  }), true);
  // Reopening between the checkout and the final confirmation must retain
  // this exact reminder, even when it is linked to a different saved set.
  const resumed = resumeBranchSwitch(checkpoint);
  assert.equal(resumed.restoreHash, hash);
  assert.deepEqual(checkpoint.incomplete.completed, ['.']);
  assert.deepEqual(pendingForTarget(checkpoint.stashes, '.', ref, resumed.setId, resumed.restoreHash), [record]);
  assert.throws(() => parseBranchSetState(JSON.stringify({ ...checkpoint, incomplete: { ...checkpoint.incomplete, restoreHash: 'stash@{0}' } })));
  assert.equal(await git(f.cwd, 'branch', '--show-current'), 'main');
  assert.equal((await f.snapshot()).clean, true);
  assert.deepEqual(pendingForTarget([record], '.', ref, 'elsewhere'), []);
  assert.deepEqual(pendingForTarget([record], '.', ref, set.id), [record]);
  assert.equal(deleteBranchSet({ ...state, stashes: [record] }, set.id).stashes[0].hash, hash);
  const [confirmed] = await planBranchSwitch(resumed, repositories, preview, true);
  assert.equal(confirmed.preview.unchanged, true);
  assert.deepEqual(recordOrigin({ targets: [] }, confirmed).targets, []);
  const restore = { type: 'apply_stash', stashRef: 'stash@{0}', expectedStashHash: hash, expectedSwitchFingerprint: confirmed.preview.fingerprint };
  await assert.rejects(() => execute({ ...restore, pop: true }), error => error.error === 'ASTRAGIT_GIT_SWITCH_CHANGED');
  await assert.rejects(() => execute({ ...restore, expectedSwitchFingerprint: 'invalid' }), error => error.error === 'ASTRAGIT_ACTION_INVALID');
  await execute(restore);
  assert.equal(await git(f.cwd, 'show', ':file.txt'), 'staged');
  assert.equal(await readFile(join(f.cwd, 'file.txt'), 'utf8'), 'unstaged\n');
  assert.equal(await git(f.cwd, 'rev-parse', 'refs/stash'), hash);
  await assert.rejects(() => execute(restore), error => error.error === 'ASTRAGIT_GIT_SWITCH_CHANGED');
  // A compatible checkout may carry both layers of local edits, but a
  // creation request must never silently reuse an existing local branch.
  await assert.rejects(() => preview(repo, initial[0].action), error => error.error === 'ASTRAGIT_GIT_BRANCH_EXISTS');
  const [carry] = await planBranchSwitch({ targets: create.targets }, repositories, preview, true);
  const carried = await execute({ ...carry.action, expectedSwitchFingerprint: carry.preview.fingerprint, stashBeforeCheckout: false });
  assert.equal(carried.snapshot.branch, 'feature/组合');
  assert.equal(carried.result.savedStash, undefined);
  assert.equal(await git(f.cwd, 'show', ':file.txt'), 'staged');
  assert.equal(await readFile(join(f.cwd, 'file.txt'), 'utf8'), 'unstaged\n');
  assert.equal(await git(f.cwd, 'rev-parse', 'refs/stash'), hash);
});

test('cancelling a pending remote deletion keeps unknown outcome semantics and records the attempted command', async t => {
  const f = await fixture(t); const branchName = await remoteBranch(f); const marker = join(f.root, 'receive-started'); const quoted = "'" + marker.replaceAll("'", "'\\''") + "'";
  await writeFile(join(f.remote, 'hooks/pre-receive'), `#!/bin/sh\nprintf '%s' "$$" > ${quoted}\nsleep 20\nexit 1\n`, { mode: 0o755 });
  const data = join(f.root, 'data'); const server = await startGitServer({ dataDirectory: data, projectRoot: f.root, apiToken: 'cancel-branch-test', secretStore: createFileSecretStore(join(data, 'secrets.json')), codexNativeEnabled: false }); f.cleanup.push(() => server.close());
  const client = createDashboardClientLike({ baseUrl: server.baseUrl, apiToken: server.apiToken }); const project = await client.createProject({ name: 'Cancellation', localPath: f.cwd }); const repository = (await client.loadProjectGitWorkbench(project.id)).repositories[0];
  const attempt = client.executeProjectGitAction(project.id, repository.id, await remoteDelete(f, branchName)).then(value => ({ value }), error => ({ error }));
  await until(() => readFile(marker, 'utf8').catch(() => ''), Boolean); assert.equal((await client.cancelProjectGitAction(project.id, repository.id)).cancelled, true);
  const result = await attempt; assert.equal(result.error.error, 'ASTRAGIT_CANCELLED'); assert.equal(result.error.operationStatus, 'unknown_after_write'); assert.equal(branchActionNeedsReview(result.error), true);
  assert.ok((await client.loadProjectGitOperations(project.id)).items[0].commands.some(command => command.includes('force-with-lease'))); assert.equal(await git(f.remote, 'rev-parse', `refs/heads/${branchName}`), repository.snapshot.remoteBranchHeads[`origin/${branchName}`]);
});
