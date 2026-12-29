import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { access, mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import test from 'node:test';
import { executeProjectGitAction, getProjectGitConflictRevision, getProjectGitRepositorySnapshot, getProjectGitStagePreview, getProjectGitSubmodules, getProjectGitSubmodulePreview, readProjectGitConflict } from '../packages/git-core/dist/index.js';
import { startGitServer } from '../packages/git-server/dist/index.js';
import { createFileSecretStore } from '../packages/git-server/dist/securityCore.js';
import { createDashboardClientLike } from '../apps/desktop/src/renderer/api/clientBootstrap.ts';
import { buildWorkspaceGitCommandRequest } from '../apps/desktop/src/renderer/features/git/api/workspaceGitCommandClient.ts';
import { getProjectGitBranchSwitchPreview } from '../packages/git-core/dist/index.js';
import { branchCreationChoices, currentRef, deleteBranchSet, filterBranchSets, matchBranchSets, parseBranchSetState, saveBranchSet, sharedLocalBranches, updatedTargets } from '../apps/desktop/src/renderer/features/git/branches/branchSets.ts';
import { planBranchSwitch, recordOrigin, resumeBranchSwitch, reviewChangeHandling, reviseSwitch, runBranchSwitch, startSwitchAttempt, switchToSet } from '../apps/desktop/src/renderer/features/git/branches/branchSetPlan.ts';

const exec = promisify(execFile);
process.env.GIT_CONFIG_GLOBAL = '/dev/null'; process.env.GIT_CONFIG_NOSYSTEM = '1';
const env = { ...process.env, LC_ALL: 'C' };
const raw = async (cwd, ...args) => (await exec('git', args, { cwd, env })).stdout;
const git = async (cwd, ...args) => (await raw(cwd, ...args)).trim();
async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'astragit-submodules-')); const cwd = join(root, 'parent'); const source = join(root, 'source');
  const closes = []; t.after(async () => { for (const close of closes) await close(); await rm(root, { recursive: true, force: true }); });
  for (const directory of [cwd, source]) {
    await mkdir(directory); await git(directory, 'init', '--initial-branch=main'); await git(directory, 'config', 'user.name', 'Module Test'); await git(directory, 'config', 'user.email', 'module@astragit.invalid'); await git(directory, 'config', 'commit.gpgsign', 'false');
    await writeFile(join(directory, 'file.txt'), 'base\n'); await git(directory, 'add', '.'); await git(directory, 'commit', '-m', 'base');
  }
  await git(source, 'branch', 'feature/module');
  const preview = change => getProjectGitSubmodulePreview(cwd, change);
  const run = async (change, expected) => executeProjectGitAction(cwd, { type: 'manage_submodule', change, expectedFingerprint: expected ?? (await preview(change)).fingerprint }, undefined, env);
  const add = async (path = 'apps/child', options = {}) => { await run({ operation: 'add', path, url: source, allowLocal: true, ...options }); await git(cwd, 'commit', '-am', 'register module'); return join(cwd, path); };
  return { root, cwd, source, closes, preview, run, add };
}

test('add stages only the gitlink and shared config, keeps unrelated changes and uses command-scoped file transport', async t => {
  const f = await fixture(t); await writeFile(join(f.cwd, 'file.txt'), 'unrelated parent draft\n');
  const change = { operation: 'add', path: 'apps/child', url: f.source, branch: 'feature/module', allowLocal: true };
  const before = await git(f.cwd, 'config', '--local', '--list'); const preview = await f.preview(change); assert.ok(preview.effects.includes('stage_gitlink_and_gitmodules'));
  await f.run(change, preview.fingerprint); const state = await getProjectGitSubmodules(f.cwd); assert.equal(state.modules.length, 1); const module = state.modules[0];
  assert.equal(module.branch, 'feature/module'); assert.equal(module.recordedSha, await git(f.source, 'rev-parse', 'HEAD')); assert.equal(module.headSha, module.recordedSha); assert.equal(module.initialized, true);
  assert.equal(await git(f.cwd, 'diff', '--cached', '--name-only'), '.gitmodules\napps/child'); assert.equal(await readFile(join(f.cwd, 'file.txt'), 'utf8'), 'unrelated parent draft\n');
  assert.equal((await git(f.cwd, 'config', '--local', '--list')).includes('protocol.file.allow'), false); assert.ok(before.includes('user.name'));
});

function branchSetRepositories(parent, child) {
  return Promise.all([[parent, '.'], [child, 'apps/child']].map(async ([localPath, relativePath]) =>
    ({ id: relativePath, relativePath, localPath, snapshot: await getProjectGitRepositorySnapshot(localPath) })));
}

test('branch sets follow the destination gitlink, leave other worktrees alone even under recursive checkout, and restore named heads', async t => {
  const f = await fixture(t);
  const child = await f.add();
  const first = await git(child, 'rev-parse', 'HEAD');
  await git(f.cwd, 'branch', 'release');
  await git(child, '-c', 'user.name=Module Test', '-c', 'user.email=module@astragit.invalid', 'commit', '--allow-empty', '-m', 'next');
  const second = await git(child, 'rev-parse', 'HEAD');
  await git(f.cwd, 'add', 'apps/child');
  await git(f.cwd, 'commit', '-m', 'advance child');
  await git(f.cwd, 'config', 'submodule.recurse', 'true');
  const repositories = () => branchSetRepositories(f.cwd, child);
  const target = { id: 'release', name: 'Release', targets: [
    { path: 'apps/child', ref: { kind: 'parent' } }, { path: '.', ref: { kind: 'branch', name: 'release' } },
  ] };
  const sets = { sets: [target], selectedId: target.id, stashes: [] };
  const before = await repositories();
  const comparison = matchBranchSets(sets, before);
  assert.deepEqual(comparison.current.rows.map(row => row.status), ['parent-changed', 'different']);
  assert.equal(filterBranchSets(comparison.matches, 'APPS/CHILD').length, 1);
  assert.deepEqual(updatedTargets(target, before), [target.targets[0], { path: '.', ref: { kind: 'branch', name: 'main' } }]);
  assert.equal(target.targets[1].ref.name, 'release');
  const plan = async request => planBranchSwitch(request, await repositories(), (repo, action) => getProjectGitBranchSwitchPreview(repo.localPath, action), false);
  const run = row => executeProjectGitAction(row.repository.localPath, { ...row.action, expectedSwitchFingerprint: row.preview.fingerprint, stashBeforeCheckout: true }, undefined, env);
  const invalid = await plan({ targets: target.targets.slice(0, 1) });
  assert.match(invalid[0].error, /parent/u);
  const missing = await plan({ targets: [{ path: 'missing', ref: { kind: 'branch', name: 'release' } }] });
  assert.match(missing[0].error, /Missing/u);
  const [parent, module] = await plan(target);
  assert.equal(parent.preview?.submoduleHeads['apps/child'], first, parent.error);
  assert.equal(module.preview?.targetSha, first, module.error);
  assert.equal(module.action.type, 'checkout_revision');
  const previous = recordOrigin(recordOrigin({ targets: [] }, parent), module);
  await run(parent);
  assert.equal(await git(child, 'rev-parse', 'HEAD'), second);
  assert.equal((await getProjectGitRepositorySnapshot(child)).branch, 'main');
  assert.equal(matchBranchSets(sets, await repositories()).current.matched, 1);
  await run(module);
  assert.equal(matchBranchSets(sets, await repositories()).current.full, true);
  assert.equal(await git(child, 'rev-parse', 'HEAD'), first);
  const back = await plan(previous);
  for (const row of back) await run(row);
  assert.equal(await git(child, 'rev-parse', 'HEAD'), second);
  assert.equal((await getProjectGitRepositorySnapshot(child)).detached, false);
  assert.equal(await git(f.cwd, 'status', '--porcelain'), '');
  await writeFile(join(child, 'file.txt'), 'local edits\n');
  const [onlyParent] = await plan({ targets: target.targets.slice(1) });
  assert.deepEqual(onlyParent.preview.changedFiles, []);
  await run(onlyParent);
  assert.equal(await readFile(join(child, 'file.txt'), 'utf8'), 'local edits\n');
  assert.equal((await getProjectGitRepositorySnapshot(f.cwd)).stashes.length, 0);
  await git(f.cwd, 'add', 'apps/child');
  await assert.rejects(() => getProjectGitBranchSwitchPreview(f.cwd, { type: 'checkout', branchName: 'main' }),
    error => error.code === 'ASTRAGIT_GIT_SWITCH_STAGED_MODULE');
  await git(f.cwd, 'restore', '--staged', '--', 'apps/child');
  await writeFile(join(f.cwd, 'file.txt'), 'parent edits\n');
  const [dirtyParent] = await plan({ targets: previous.targets.filter(item => item.path === '.') });
  assert.deepEqual(dirtyParent.preview.changedFiles, ['file.txt']);
  const changedParent = await run(dirtyParent);
  assert.ok(changedParent.savedStash);
  assert.equal(await git(child, 'rev-parse', 'HEAD'), second);
  assert.equal(await readFile(join(child, 'file.txt'), 'utf8'), 'local edits\n');
  await git(f.cwd, 'rm', '--cached', '--', 'apps/child');
  await assert.rejects(() => getProjectGitBranchSwitchPreview(f.cwd, { type: 'checkout', branchName: 'release' }),
    error => error.code === 'ASTRAGIT_GIT_SWITCH_STAGED_MODULE');
  assert.equal(await readFile(join(child, 'file.txt'), 'utf8'), 'local edits\n');
});

test('a refused second switch preserves the first return point, retries only pending work and associates the stash with the source set', async t => {
  const f = await fixture(t);
  const child = await f.add();
  await git(f.cwd, 'branch', 'release');
  await git(child, 'branch', 'hotfix');
  const repositories = () => branchSetRepositories(f.cwd, child);
  const target = (path, name) => ({ path, ref: { kind: 'branch', name } });
  const source = { id: 'dev', name: 'Development', targets: [target('.', 'main'), target('apps/child', 'main')] };
  const request = { setId: 'release', name: 'Release', targets: [target('.', 'release'), target('apps/child', 'hotfix')] };
  const plan = async (selection = request) => planBranchSwitch(selection, await repositories(), (repo, action) => getProjectGitBranchSwitchPreview(repo.localPath, action), false);
  let state = { sets: [source, { ...request, id: request.setId }], stashes: [], selectedId: source.id };
  assert.deepEqual(sharedLocalBranches(await repositories()), ['main']);
  const attempt = startSwitchAttempt(source);
  const applied = [];
  const options = {
    zh: false, strategy: 'stash', report: () => {}, stopped: () => false, save: next => { state = next; return true; },
    execute: async (repo, action) => {
      applied.push(repo.relativePath);
      const result = await executeProjectGitAction(repo.localPath, action, undefined, env);
      return { outcome: result.outcome, response: { result, snapshot: await getProjectGitRepositorySnapshot(repo.localPath) } };
    },
  };
  const run = (rows, strategy = 'stash') => runBranchSwitch(request, rows, state, attempt, { ...options, strategy });
  const rows = await plan();
  assert.equal(await run([...rows, { target: target('missing', 'main'), error: 'Missing' }]), false);
  assert.equal(await run([rows[0], rows[0]]), false);
  assert.equal(await run([rows[0], { ...rows[1], target: source.targets[1] }]), false);
  assert.deepEqual(applied, []);
  await writeFile(join(child, 'file.txt'), 'draft after review\n');
  assert.equal(await run(rows), false);
  assert.deepEqual(state.previous.targets, source.targets.slice(0, 1));
  assert.equal(state.stashes.length, 0);
  assert.equal(state.selectedId, source.id);
  const paused = parseBranchSetState(JSON.stringify(state));
  assert.deepEqual(paused.incomplete.completed, ['.']);
  assert.equal(switchToSet(paused, paused.sets[1]).resume, paused.incomplete);
  assert.equal(startSwitchAttempt(undefined, paused).source.id, source.id);
  const renamed = saveBranchSet(paused, { ...paused.sets[1], name: 'Release v2', targets: [...request.targets].reverse() }, await repositories());
  assert.equal(renamed.incomplete.setId, request.setId);
  assert.equal(switchToSet(renamed, renamed.sets[0]).resume.name, 'Release v2');
  const edited = saveBranchSet(paused, { ...paused.sets[1], targets: source.targets }, await repositories());
  assert.equal(edited.incomplete.setId, undefined);
  assert.deepEqual(resumeBranchSwitch(edited).targets, request.targets);
  assert.equal(deleteBranchSet(paused, request.setId).incomplete.setId, undefined);
  assert.throws(() => parseBranchSetState(JSON.stringify({ ...paused, incomplete: { ...paused.incomplete, completed: ['apps/child'] } })));
  const retry = await plan();
  assert.equal(await run(retry, 'stop'), false);
  assert.deepEqual(applied, ['.', 'apps/child']);
  const checkpoints = [];
  assert.equal(await runBranchSwitch(request, retry, state, attempt, { ...options, save: next => {
    checkpoints.push(parseBranchSetState(JSON.stringify(next)));
    return options.save(next);
  } }), true);
  const uncertain = checkpoints[0];
  assert.equal(resumeBranchSwitch(uncertain).resume.pendingStashPath, 'apps/child');
  assert.deepEqual(uncertain.stashes, []);
  assert.throws(() => parseBranchSetState(JSON.stringify({ ...uncertain, incomplete: { ...uncertain.incomplete, pendingStashPath: 'unrelated' } })));
  assert.equal(checkpoints[1].incomplete.pendingStashPath, undefined);
  assert.equal(checkpoints[1].stashes[0].hash, await git(child, 'rev-parse', 'refs/stash'));
  assert.deepEqual(applied, ['.', 'apps/child', 'apps/child']);
  assert.equal(state.selectedId, request.setId);
  assert.equal(state.incomplete, undefined);
  assert.deepEqual(state.previous.targets, source.targets);
  assert.equal(state.stashes[0].setId, source.id);
  assert.equal(state.stashes[0].hash, await git(child, 'rev-parse', 'refs/stash'));
  assert.equal(await git(child, 'show', 'refs/stash:file.txt'), 'draft after review');
  // A stop between repositories leaves the rest alone and keeps a return point
  // for exactly the repository that moved, even for an unnamed switch.
  const back = { targets: state.previous.targets, name: 'Return' };
  const returning = await plan(back);
  let stopped = false;
  assert.equal(await runBranchSwitch(back, returning, state, startSwitchAttempt(), {
    ...options, stopped: () => stopped, report: (_, status) => { if (status === 'done') stopped = true; },
  }), false);
  assert.equal(stopped, true);
  assert.equal(await git(f.cwd, 'branch', '--show-current'), 'main');
  assert.equal(await git(child, 'branch', '--show-current'), 'hotfix');
  assert.deepEqual(state.previous.targets, [target('.', 'release')]);
  assert.equal(state.stashes[0].hash, await git(child, 'rev-parse', 'refs/stash'));
});

test('branch sets resume mixed creation after reopening without recreating a confirmed branch or assuming an uncertain outcome', async t => {
  const f = await fixture(t);
  const child = await f.add();
  const name = 'feature/combined';
  await git(child, 'branch', name);
  const existing = await git(child, 'rev-parse', name);
  const repositories = () => branchSetRepositories(f.cwd, child);
  const initial = await repositories();
  const refs = new Map(initial.map(repo => [repo.relativePath, currentRef(repo)]));
  assert.equal(branchCreationChoices(initial, name, refs, new Set()).requiresChoice, true);
  assert.equal(branchCreationChoices(initial, 'another', refs, new Set(['apps/child'])).requiresChoice, true);
  const choices = branchCreationChoices(initial, name, refs, new Set(['apps/child']));
  assert.equal(choices.requiresChoice, false);
  assert.deepEqual([...choices.bases.keys()], ['.']);
  const targets = initial.map(repo => ({ path: repo.relativePath, ref: { kind: 'branch', name } }));
  const set = { id: 'new', name: 'Combined', targets };
  const request = { name: set.name, setId: set.id, targets, save: set, create: { bases: choices.bases } };
  const plan = async selection => planBranchSwitch(selection, await repositories(), (repo, action) => getProjectGitBranchSwitchPreview(repo.localPath, action), false);
  let state = parseBranchSetState(null);
  let provisional;
  const executed = [];
  const options = {
    zh: false, strategy: 'stash', report: () => {}, stopped: () => false,
    save: next => { state = parseBranchSetState(JSON.stringify(next)); provisional ??= state; return true; },
    execute: async (repo, action) => {
      assert.ok(state.previous.targets.some(item => item.path === repo.relativePath));
      executed.push([repo.relativePath, action.type]);
      const result = await executeProjectGitAction(repo.localPath, action, undefined, env);
      return { outcome: result.outcome, response: { result, snapshot: await getProjectGitRepositorySnapshot(repo.localPath) } };
    },
  };
  const rows = await plan(request);
  assert.deepEqual(rows.map(row => row.action.type), ['create_branch', 'checkout']);
  assert.equal(await runBranchSwitch(request, rows, state, startSwitchAttempt(), { ...options, save: () => false }), false);
  assert.equal(executed.length, 0);
  assert.equal(await runBranchSwitch(request, rows, state, startSwitchAttempt(), { ...options, stopped: () => executed.length > 0 }), false);
  assert.equal(state.sets.length, 0);
  assert.deepEqual(state.incomplete.completed, ['.']);
  assert.doesNotMatch(JSON.stringify(state), /fingerprint|stashBeforeCheckout|strategy|localPath/i);
  // A crash before a successful outcome was recorded cannot grant reuse.
  const uncertain = await plan(resumeBranchSwitch(provisional));
  assert.match(uncertain[0].error, /already exists/u);
  assert.equal(uncertain[0].existing.targetSha, provisional.incomplete.pendingCreation.targetSha);
  assert.equal(uncertain[0].preview, undefined);
  assert.equal(await runBranchSwitch(resumeBranchSwitch(provisional), uncertain, provisional, startSwitchAttempt(undefined, provisional), options), false);
  assert.equal(executed.length, 1);
  const approved = reviseSwitch(resumeBranchSwitch(provisional), uncertain[0], { kind: 'reuse' }, new Set());
  assert.equal((await plan(approved))[0].preview.unchanged, true);
  assert.equal(provisional.incomplete.bases.length, 1);
  assert.throws(() => parseBranchSetState(JSON.stringify({ ...provisional, incomplete: { ...provisional.incomplete,
    pendingCreation: { path: 'apps/child', targetSha: existing } } })));
  const resumed = resumeBranchSwitch(state);
  const pending = await plan(resumed);
  assert.equal(pending[0].preview.unchanged, true);
  assert.equal(pending[0].action.type, 'checkout');
  assert.equal(await runBranchSwitch(resumed, pending, state, startSwitchAttempt(undefined, state), options), true);
  assert.deepEqual(executed, [['.', 'create_branch'], ['apps/child', 'checkout']]);
  assert.deepEqual(state.sets, [set]);
  assert.equal(state.selectedId, set.id);
  assert.equal(resumeBranchSwitch(state), undefined);
  assert.deepEqual(state.previous.targets, [...refs].map(([path, ref]) => ({ path, ref })));
  assert.equal(await git(child, 'rev-parse', 'HEAD'), existing);
  assert.equal(matchBranchSets(state, await repositories()).current.full, true);
  await writeFile(join(f.cwd, 'file.txt'), 'save in parent\n');
  await writeFile(join(child, 'file.txt'), 'carry in child\n');
  const back = { name: 'Return', targets: state.previous.targets, back: true };
  const backRows = await plan(back);
  const overrides = new Map([['apps/child', 'carry']]);
  const same = await plan(back);
  assert.deepEqual(reviewChangeHandling(backRows, same, 'stash', overrides), { strategy: 'stash', overrides, reset: false });
  assert.deepEqual(reviewChangeHandling(backRows, same.slice(1), 'stash', overrides), { strategy: 'carry', overrides: new Map(), reset: false });
  await writeFile(join(child, 'file.txt'), 'new edit in child\n');
  const changed = await plan(back);
  assert.deepEqual(reviewChangeHandling(backRows, changed, 'carry', new Map()), {
    strategy: 'stash', overrides: new Map([['.', 'carry']]), reset: true,
  });
  assert.equal(reviewChangeHandling(backRows, changed, 'stop', overrides).strategy, 'stop');
  assert.equal(await runBranchSwitch(back, backRows, state, startSwitchAttempt(set), { ...options, overrides, strategy: 'stop' }), false);
  assert.equal(executed.length, 2);
  assert.equal(await runBranchSwitch(back, changed, state, startSwitchAttempt(set), { ...options, overrides }), true);
  assert.equal(state.stashes.length, 1);
  assert.equal(state.stashes[0].path, '.');
  assert.equal(state.stashes[0].setId, set.id);
  assert.equal(await git(f.cwd, 'show', 'refs/stash:file.txt'), 'save in parent');
  assert.equal(await git(child, 'stash', 'list'), '');
  assert.equal(await readFile(join(child, 'file.txt'), 'utf8'), 'new edit in child\n');
});

test('branch sets can adjust a remaining repository after a stop without changing the saved set or the original return point', async t => {
  const f = await fixture(t);
  const child = await f.add();
  await git(f.cwd, 'branch', 'release');
  await git(child, 'branch', 'release');
  const repositories = () => branchSetRepositories(f.cwd, child);
  const initial = await repositories();
  const targets = initial.map(repo => ({ path: repo.relativePath, ref: { kind: 'branch', name: 'release' } }));
  const set = { id: 'ship', name: 'Ship', targets };
  let state = { sets: [set], stashes: [] };
  const request = switchToSet(state, set);
  const plan = async selection => planBranchSwitch(selection, await repositories(), (repo, action) => getProjectGitBranchSwitchPreview(repo.localPath, action), true);
  const executed = [];
  const options = {
    zh: true, strategy: 'stash', report: () => {}, stopped: () => false,
    save: next => { state = parseBranchSetState(JSON.stringify(next)); return true; },
    execute: async (repo, action) => {
      executed.push([repo.relativePath, action.type]);
      const result = await executeProjectGitAction(repo.localPath, action, undefined, env);
      return { outcome: result.outcome, response: { result, snapshot: await getProjectGitRepositorySnapshot(repo.localPath) } };
    },
  };
  assert.equal(await runBranchSwitch(request, await plan(request), state, startSwitchAttempt(), { ...options, stopped: () => executed.length === 1 }), false);
  await git(child, 'branch', '-d', 'release');
  const interrupted = resumeBranchSwitch(state);
  const attempt = startSwitchAttempt(undefined, state);
  const [done, missing] = await plan(interrupted);
  assert.equal(missing.errorCode, 'ASTRAGIT_GIT_BRANCH_NOT_FOUND');
  const edit = { kind: 'target', ref: { kind: 'branch', name: 'feature/module' }, base: { kind: 'remote', name: 'origin/feature/module' } };
  assert.equal(reviseSwitch(interrupted, done, edit, attempt.completed), interrupted);
  const revised = reviseSwitch(interrupted, missing, edit, attempt.completed);
  assert.equal(revised.adjusted, true);
  assert.equal(revised.setId, undefined);
  assert.deepEqual(revised.targets[0], done.target);
  assert.deepEqual(state.sets, [set]);
  const rows = await plan(revised);
  assert.equal(rows[0].preview.unchanged, true);
  assert.equal(rows[1].preview?.upstreamRef, 'refs/remotes/origin/feature/module', rows[1].error);
  assert.equal(await runBranchSwitch(revised, rows, state, attempt, options), true);
  assert.deepEqual(executed, [['.', 'checkout'], ['apps/child', 'create_branch']]);
  assert.deepEqual(state.previous.targets, initial.map(repo => ({ path: repo.relativePath, ref: currentRef(repo) })));
  assert.equal(state.selectedId, undefined);
  assert.equal(state.incomplete, undefined);
  assert.deepEqual(state.sets, [set]);
  assert.equal(await git(child, 'rev-parse', '--symbolic-full-name', '@{u}'), 'refs/remotes/origin/feature/module');
  const back = { ...state.previous, back: true, name: 'Return' };
  const returning = await plan(back);
  assert.equal(reviseSwitch(back, returning[1], edit, new Set()), back);
  assert.equal(await runBranchSwitch(back, returning, state, startSwitchAttempt(), options), true);
  assert.deepEqual((await repositories()).map(currentRef), initial.map(currentRef));
  assert.ok((await getProjectGitRepositorySnapshot(child)).localBranches.includes('feature/module'));
});

test('stage resolves a submodule merge conflict at the checked-out commit and preserves child edits', async t => {
  const f = await fixture(t);
  const path = 'apps/child';
  const cwd = await realpath(f.cwd);
  const child = await f.add(path);
  const base = await git(child, 'rev-parse', 'HEAD');
  await git(f.source, 'commit', '--allow-empty', '-m', 'current child');
  const current = await git(f.source, 'rev-parse', 'HEAD');
  await git(f.source, 'switch', '-c', 'incoming', base);
  await git(f.source, 'commit', '--allow-empty', '-m', 'incoming child');
  const incoming = await git(f.source, 'rev-parse', 'HEAD');
  await git(child, '-c', 'protocol.file.allow=always', 'fetch', 'origin');

  await git(f.cwd, 'switch', '-c', 'incoming');
  await git(child, 'switch', '--detach', incoming);
  await git(f.cwd, 'commit', '-am', 'incoming gitlink');
  const incomingParent = await git(f.cwd, 'rev-parse', 'HEAD');
  await git(f.cwd, 'switch', 'main');
  await git(child, 'switch', '--detach', current);
  await git(f.cwd, 'commit', '-am', 'current gitlink');
  const currentParent = await git(f.cwd, 'rev-parse', 'HEAD');
  await assert.rejects(() => git(f.cwd, 'merge', '--no-edit', 'incoming'));

  const conflict = await readProjectGitConflict(f.cwd, path);
  assert.equal(conflict.kind, 'gitlink');
  assert.deepEqual(conflict.indexStages.map(stage => stage.oid), [base, current, incoming]);
  assert.equal(conflict.worktreeGitlinkSha, current);
  const revision = await getProjectGitConflictRevision(cwd, path);
  const preview = await getProjectGitStagePreview(f.cwd, { paths: [path] });
  const stage = expectedFingerprint => executeProjectGitAction(f.cwd, { type: 'stage', paths: [path], largeFileReview: { expectedFingerprint } }, undefined, env);

  await git(child, 'update-ref', 'HEAD', incoming);
  assert.notEqual(await getProjectGitConflictRevision(cwd, path), revision);
  assert.equal((await readProjectGitConflict(f.cwd, path)).worktreeGitlinkSha, incoming);
  await assert.rejects(() => stage(preview.fingerprint), { code: 'ASTRAGIT_GIT_STAGE_CHANGED' });
  assert.notEqual(await git(f.cwd, 'ls-files', '--unmerged'), '');

  await writeFile(join(child, 'file.txt'), 'uncommitted child edit\n');
  const reviewed = await getProjectGitStagePreview(f.cwd, { paths: [path] });
  assert.deepEqual(reviewed.largeFiles, []);
  assert.equal((await stage(reviewed.fingerprint)).outcome, 'completed');
  const snapshot = await getProjectGitRepositorySnapshot(f.cwd);
  assert.deepEqual(snapshot.conflictFiles, []);
  assert.equal(snapshot.integrationState, 'merge');
  assert.equal(snapshot.fileStatuses.find(file => file.path === path).indexStatus, 'M');
  assert.equal(await git(f.cwd, 'rev-parse', `:${path}`), incoming);

  const commit = () => executeProjectGitAction(f.cwd, { type: 'commit', message: 'Resolve submodule merge', requireMerge: true }, undefined, env);
  assert.equal((await commit()).outcome, 'completed');
  const [, ...parents] = (await git(f.cwd, 'rev-list', '--parents', '-n', '1', 'HEAD')).split(' ');
  assert.deepEqual(parents, [currentParent, incomingParent]);
  await assert.rejects(commit, { code: 'ASTRAGIT_GIT_INTEGRATION_CHANGED' });
  assert.match(await git(f.cwd, 'ls-tree', 'HEAD', '--', path), new RegExp(`^160000 commit ${incoming}\\t`, 'u'));
  assert.equal(await readFile(join(child, 'file.txt'), 'utf8'), 'uncommitted child edit\n');
});

test('adopting and unregistering an existing repository preserves dirty and untracked content and its Git identity', async t => {
  const f = await fixture(t); const child = join(f.cwd, 'existing'); await git(f.cwd, 'clone', f.source, child);
  await writeFile(join(child, 'file.txt'), 'local edit\n'); await writeFile(join(child, 'untracked.txt'), 'do not delete');
  const change = { operation: 'add', path: 'existing', url: f.source, allowLocal: true };
  await assert.rejects(() => f.preview(change), error => error.code === 'ASTRAGIT_GIT_SUBMODULE_ADOPT_REQUIRED');
  await f.run({ ...change, adoptExisting: true }); await git(f.cwd, 'commit', '-am', 'adopt');
  const head = await git(child, 'rev-parse', 'HEAD'); await f.run({ operation: 'remove', path: 'existing', keepFiles: true });
  assert.equal(await git(child, 'rev-parse', 'HEAD'), head); assert.equal(await readFile(join(child, 'file.txt'), 'utf8'), 'local edit\n'); assert.equal(await readFile(join(child, 'untracked.txt'), 'utf8'), 'do not delete');
  assert.deepEqual((await getProjectGitSubmodules(f.cwd)).modules, []); assert.equal(await git(f.cwd, 'ls-files', '--', 'existing'), '');
  assert.equal(await git(f.cwd, 'config', '--file', '.gitmodules', '--list'), '');
});

test('URL and branch edits retain native staging semantics and sync copies shared URLs without fetching', async t => {
  const f = await fixture(t); const child = await f.add(); const alternate = join(f.root, 'alternate.git'); await git(f.root, 'clone', '--bare', f.source, alternate);
  await f.run({ operation: 'set_url', path: 'apps/child', url: alternate });
  assert.equal(await git(f.cwd, 'config', '--file', '.gitmodules', 'submodule.apps/child.url'), alternate);
  assert.equal(await git(child, 'remote', 'get-url', 'origin'), alternate); assert.equal(await git(f.cwd, 'diff', '--cached', '--name-only'), '');
  await f.run({ operation: 'set_branch', path: 'apps/child', branch: '.' }); assert.equal((await getProjectGitSubmodules(f.cwd)).modules[0].branch, '.');
  await f.run({ operation: 'set_branch', path: 'apps/child', branch: null }); assert.equal((await getProjectGitSubmodules(f.cwd)).modules[0].branch, null);
  await git(f.cwd, 'config', 'submodule.apps/child.url', 'https://example.invalid/unused'); await f.run({ operation: 'sync', path: 'apps/child' });
  assert.equal(await git(f.cwd, 'config', 'submodule.apps/child.url'), alternate); assert.equal(await git(child, 'rev-parse', 'HEAD'), await git(f.source, 'rev-parse', 'HEAD'));
});

test('deinit retains recorded version and object database, update restores it and overrides custom update commands', async t => {
  const f = await fixture(t); const child = await f.add(); const recorded = await git(child, 'rev-parse', 'HEAD');
  await f.run({ operation: 'deinit', path: 'apps/child' }); assert.equal((await getProjectGitSubmodules(f.cwd)).modules[0].initialized, false);
  assert.ok((await git(f.cwd, 'ls-files', '--stage', '--', 'apps/child')).startsWith(`160000 ${recorded}`)); await access(join(f.cwd, '.git/modules/apps/child/objects'));
  await git(f.cwd, 'config', 'submodule.apps/child.update', `!touch '${join(f.root, 'unexpected')}'`);
  await f.run({ operation: 'update', path: 'apps/child', allowLocal: true }); assert.equal(await git(child, 'rev-parse', 'HEAD'), recorded); await assert.rejects(() => access(join(f.root, 'unexpected')));
  await git(child, 'config', 'user.name', 'Module Test'); await git(child, 'config', 'user.email', 'module@astragit.invalid'); await git(child, 'config', 'commit.gpgsign', 'false');
  await writeFile(join(f.source, 'file.txt'), 'remote\n'); await git(f.source, 'commit', '-am', 'remote next');
  await f.run({ operation: 'update', path: 'apps/child', remote: true, allowLocal: true }); assert.equal(await git(child, 'rev-parse', 'HEAD'), await git(f.source, 'rev-parse', 'HEAD')); assert.notEqual(await git(child, 'rev-parse', 'HEAD'), recorded);
});

test('worktree removal refuses dirty, ignored and hidden modifications, then removes only a clean module', async t => {
  const f = await fixture(t); const child = await f.add(); const change = { operation: 'remove', path: 'apps/child', keepFiles: false };
  await writeFile(join(child, '.local-cache'), 'ignored'); await writeFile(join(child, '.gitignore'), '.local-cache\n');
  await assert.rejects(() => f.preview(change), error => error.code === 'ASTRAGIT_GIT_SUBMODULE_DIRTY'); await rm(join(child, '.local-cache')); await rm(join(child, '.gitignore'));
  await git(child, 'update-index', '--assume-unchanged', 'file.txt'); await writeFile(join(child, 'file.txt'), 'hidden\n'); const index = await readFile(join(f.cwd, '.git/modules/apps/child/index'));
  await assert.rejects(() => f.preview(change), error => error.code === 'ASTRAGIT_GIT_SUBMODULE_DIRTY'); assert.deepEqual(await readFile(join(f.cwd, '.git/modules/apps/child/index')), index);
  await writeFile(join(child, 'file.txt'), 'base\n'); await git(child, 'update-index', '--no-assume-unchanged', 'file.txt');
  await f.run(change); await assert.rejects(() => access(child)); await access(join(f.cwd, '.git/modules/apps/child/objects')); assert.equal(await git(f.cwd, 'config', '--file', '.gitmodules', '--list'), '');
});

test('frozen confirmation refuses child byte changes, parent index changes and changed options', async t => {
  const f = await fixture(t); const child = await f.add(); const change = { operation: 'set_branch', path: 'apps/child', branch: 'main' }; const preview = await f.preview(change);
  await writeFile(join(child, 'file.txt'), 'after preview\n'); await assert.rejects(() => f.run(change, preview.fingerprint), error => error.code === 'ASTRAGIT_GIT_SUBMODULE_CHANGED');
  await writeFile(join(child, 'file.txt'), 'base\n'); const next = await f.preview(change); await writeFile(join(f.cwd, 'new.txt'), 'new'); await git(f.cwd, 'add', 'new.txt');
  await assert.rejects(() => f.run(change, next.fingerprint), error => error.code === 'ASTRAGIT_GIT_SUBMODULE_CHANGED');
  const current = await f.preview(change); await assert.rejects(() => f.run({ ...change, branch: null }, current.fingerprint), error => error.code === 'ASTRAGIT_GIT_SUBMODULE_CHANGED');
});

test('shared unstaged edits are not swept into add or remove and partial writes report uncertainty', async t => {
  const f = await fixture(t); const child = await f.add(); const change = { operation: 'remove', path: 'apps/child', keepFiles: true };
  const original = await readFile(join(f.cwd, '.gitmodules')); await writeFile(join(f.cwd, '.gitmodules'), Buffer.concat([original, Buffer.from('\n# user draft\n')]));
  await assert.rejects(() => f.preview(change), error => error.code === 'ASTRAGIT_GIT_SUBMODULE_CONFIG_DIRTY'); assert.ok((await git(f.cwd, 'ls-files', '--', 'apps/child')).length);
  await writeFile(join(f.cwd, '.gitmodules'), original); const preview = await f.preview(change); await writeFile(join(f.cwd, '.gitmodules.lock'), 'other process');
  await assert.rejects(() => f.run(change, preview.fingerprint), error => error.code === 'ASTRAGIT_GIT_SUBMODULE_OUTCOME_UNKNOWN' && error.operationStatus === 'unknown_after_write' && error.details.includes('completedCommands'));
  assert.equal(await git(f.cwd, 'ls-files', '--', 'apps/child'), ''); assert.equal(await readFile(join(child, 'file.txt'), 'utf8'), 'base\n');
});

test('literal special paths roundtrip while unsafe, overlapping and symlink paths are refused', async t => {
  const f = await fixture(t); const path = 'space dir/child\n[?]'; await f.add(path); assert.equal((await getProjectGitSubmodules(f.cwd)).modules[0].path, path);
  await f.run({ operation: 'remove', path, keepFiles: true }); assert.equal(await git(join(f.cwd, path), 'rev-parse', 'HEAD'), await git(f.source, 'rev-parse', 'HEAD'));
  for (const invalid of ['../outside', '/tmp/outside', '.git/config', 'a/.GiT/objects', 'a/../b', 'C:\\outside']) await assert.rejects(() => f.preview({ operation: 'add', path: invalid, url: f.source }), error => error.code === 'ASTRAGIT_GIT_SUBMODULE_PATH');
  await symlink(f.source, join(f.cwd, 'linked')); await assert.rejects(() => f.preview({ operation: 'add', path: 'linked/child', url: f.source }), error => error.code === 'ASTRAGIT_GIT_SUBMODULE_PATH');
  await f.add('actual'); await assert.rejects(() => f.preview({ operation: 'add', path: 'actual/nested', url: f.source }), error => error.code === 'ASTRAGIT_GIT_SUBMODULE_PATH');
});

test('HTTP preview is read-only and durable mutation replay after server restart never clones twice', async t => {
  const f = await fixture(t); const data = join(f.root, 'data'); const options = { dataDirectory: data, projectRoot: f.root, apiToken: 'submodule-test', secretStore: createFileSecretStore(join(data, 'secrets.json')), codexNativeEnabled: false };
  let server = await startGitServer(options); f.closes.push(() => server.close()); let client = createDashboardClientLike({ baseUrl: server.baseUrl, apiToken: server.apiToken }); const project = await client.createProject({ name: 'Modules', localPath: f.cwd }); const repository = (await client.loadProjectGitWorkbench(project.id)).repositories[0];
  assert.deepEqual((await client.loadRepositoryGitSubmodules(project.id, repository.id)).modules, []);
  const change = { operation: 'add', path: 'child', url: f.source, allowLocal: true }; const preview = await client.previewRepositoryGitSubmodule(project.id, repository.id, change);
  await assert.rejects(() => access(join(f.cwd, 'child'))); const action = { type: 'manage_submodule', change, expectedFingerprint: preview.fingerprint }; const request = await buildWorkspaceGitCommandRequest({ commandType: 'git.workbench.repository.action', scopeKind: 'git_repository', scopeId: repository.id, value: action });
  const send = () => fetch(`${server.baseUrl}/api/projects/${project.id}/git/workbench/repositories/${repository.id}/actions`, { method: 'POST', headers: { 'x-astragit-api-token': server.apiToken, 'Content-Type': 'application/json' }, body: JSON.stringify(request) });
  const first = await send(); assert.equal(first.status, 200); const result = await first.json(); assert.equal(result.result.outcome, 'completed');
  await server.close(); server = await startGitServer(options); client = createDashboardClientLike({ baseUrl: server.baseUrl, apiToken: server.apiToken }); const replay = await send(); assert.equal(replay.status, 200); assert.deepEqual(await replay.json(), result); assert.equal((await client.loadRepositoryGitSubmodules(project.id, repository.id)).modules.length, 1);
});


test('the same child commit on a different branch invalidates preview, as does an adopted repository new empty commit', async t => {
  const f = await fixture(t); const child = await f.add(); const change = { operation: 'update', path: 'apps/child', strategy: 'merge' }; const preview = await f.preview(change);
  await git(child, 'switch', '-c', 'other-branch');
  await assert.rejects(() => f.run(change, preview.fingerprint), error => error.code === 'ASTRAGIT_GIT_SUBMODULE_CHANGED');
  const existing = join(f.cwd, 'existing'); await git(f.cwd, 'clone', f.source, existing); const adopt = { operation: 'add', path: 'existing', url: f.source, adoptExisting: true }; const initial = await f.preview(adopt); assert.equal(initial.existingHeadSha, await git(existing, 'rev-parse', 'HEAD'));
  await git(existing, 'config', 'user.name', 'Test'); await git(existing, 'config', 'user.email', 'test@astragit.invalid'); await git(existing, 'config', 'commit.gpgsign', 'false'); await git(existing, 'commit', '--allow-empty', '-m', 'same tree, new identity');
  await assert.rejects(() => f.run(adopt, initial.fingerprint), error => error.code === 'ASTRAGIT_GIT_SUBMODULE_CHANGED');
});

test('absorbing embedded Git metadata enables deinit without losing objects or worktree edits', async t => {
  const f = await fixture(t); const child = join(f.cwd, 'existing'); await git(f.cwd, 'clone', f.source, child); await f.run({ operation: 'add', path: 'existing', url: f.source, adoptExisting: true }); await git(f.cwd, 'commit', '-am', 'adopt');
  await assert.rejects(() => f.preview({ operation: 'deinit', path: 'existing' }), error => error.code === 'ASTRAGIT_GIT_SUBMODULE_BLOCKED');
  await writeFile(join(child, 'file.txt'), 'retained during absorption\n'); const head = await git(child, 'rev-parse', 'HEAD');
  await f.run({ operation: 'absorb', path: 'existing' }); assert.equal(await readFile(join(child, 'file.txt'), 'utf8'), 'retained during absorption\n'); assert.match(await readFile(join(child, '.git'), 'utf8'), /^gitdir:/u); assert.equal(await git(child, 'rev-parse', 'HEAD'), head);
  await writeFile(join(child, 'file.txt'), 'base\n'); await f.run({ operation: 'deinit', path: 'existing' }); await access(join(f.cwd, '.git/modules/existing/objects'));
});

test('nested ignored files block removal, and clean nested modules preserve their object databases', async t => {
  const f = await fixture(t); const child = await f.add(); await git(child, 'config', 'user.name', 'Nested Test'); await git(child, 'config', 'user.email', 'nested@astragit.invalid'); await git(child, 'config', 'commit.gpgsign', 'false');
  await git(child, '-c', 'protocol.file.allow=always', 'submodule', 'add', f.source, 'nested'); await git(child, 'commit', '-am', 'nested module'); await git(f.cwd, 'add', 'apps/child'); await git(f.cwd, 'commit', '-m', 'update gitlink');
  const nested = join(child, 'nested'); await git(nested, 'config', 'core.excludesFile', join(f.root, 'ignore')); await writeFile(join(f.root, 'ignore'), 'cache.tmp\n'); await writeFile(join(nested, 'cache.tmp'), 'nested cache');
  const change = { operation: 'remove', path: 'apps/child', keepFiles: false };
  await assert.rejects(() => f.preview(change), error => error.code === 'ASTRAGIT_GIT_SUBMODULE_DIRTY'); assert.equal(await readFile(join(nested, 'cache.tmp'), 'utf8'), 'nested cache');
  await rm(join(nested, 'cache.tmp')); await f.run(change); await access(join(f.cwd, '.git/modules/apps/child/modules/nested/objects'));
});

test('cancelling an in-flight clone reports uncertain state without retrying or claiming rollback', async t => {
  const f = await fixture(t); const script = join(f.root, 'ssh-helper'); const marker = join(f.root, 'ssh-started');
  const quote = value => "'" + value.replaceAll("'", "'\\''") + "'";
  await writeFile(script, `#!/bin/sh\necho started > ${quote(marker)}\nsleep 20\nexit 1\n`, { mode: 0o755 });
  const change = { operation: 'add', path: 'cancelled', url: 'ssh://example.invalid/repository.git' }; const preview = await f.preview(change); const controller = new AbortController();
  const pending = executeProjectGitAction(f.cwd, { type: 'manage_submodule', change, expectedFingerprint: preview.fingerprint }, controller.signal, { ...env, GIT_SSH_COMMAND: quote(script), GIT_SSH_VARIANT: 'ssh' }).then(value => ({ value }), error => ({ error }));
  let started = false; for (let attempt = 0; attempt < 250; attempt += 1) { try { await access(marker); started = true; break; } catch { await new Promise(resolve => setTimeout(resolve, 20)); } }
  controller.abort(); const result = await pending; assert.equal(started, true); assert.equal(result.error?.code, 'ASTRAGIT_GIT_SUBMODULE_OUTCOME_UNKNOWN'); assert.equal(result.error?.operationStatus, 'unknown_after_write'); assert.equal(await git(f.cwd, 'ls-files', '--', 'cancelled'), '');
});


test('malformed shared names, duplicate paths and invalid typed options fail before any Git write', async t => {
  const f = await fixture(t); await f.add(); const before = await git(f.cwd, 'ls-files', '--stage');
  await git(f.cwd, 'config', '--file', '.gitmodules', 'submodule.duplicate.path', 'apps/child'); await assert.rejects(() => getProjectGitSubmodules(f.cwd), error => error.code === 'ASTRAGIT_GIT_SUBMODULE_CONFIG');
  await git(f.cwd, 'config', '--file', '.gitmodules', '--remove-section', 'submodule.duplicate'); await git(f.cwd, 'config', '--file', '.gitmodules', 'submodule.bad\tname.path', 'another');
  await assert.rejects(() => getProjectGitSubmodules(f.cwd), error => error.code === 'ASTRAGIT_GIT_SUBMODULE_CONFIG');
  assert.equal(await git(f.cwd, 'ls-files', '--stage'), before);
  await assert.rejects(() => f.preview({ operation: 'update', path: 'apps/child', recursive: 'false' }), error => error.code === 'ASTRAGIT_GIT_SUBMODULE_INVALID');
  await assert.rejects(() => f.preview({ operation: ['update'], path: 'apps/child' }), error => error.code === 'ASTRAGIT_GIT_SUBMODULE_INVALID');
  await assert.rejects(() => f.preview({ operation: 'update', strategy: ['checkout'], path: 'apps/child' }), error => error.code === 'ASTRAGIT_GIT_SUBMODULE_INVALID');
});


test('updating a healthy module during unrelated parent conflicts preserves integration and reports the update itself completed', async t => {
  const f = await fixture(t); const child = await f.add(); await git(f.cwd, 'switch', '-c', 'incoming'); await writeFile(join(f.cwd, 'file.txt'), 'incoming\n'); await git(f.cwd, 'commit', '-am', 'incoming');
  await git(f.cwd, 'switch', 'main'); await writeFile(join(f.cwd, 'file.txt'), 'current\n'); await git(f.cwd, 'commit', '-am', 'current'); await assert.rejects(() => git(f.cwd, 'merge', 'incoming'));
  const mergeHead = await readFile(join(f.cwd, '.git/MERGE_HEAD')); const status = await raw(f.cwd, 'status', '--porcelain=v1', '-z'); const childHead = await git(child, 'rev-parse', 'HEAD');
  const result = await f.run({ operation: 'update', path: 'apps/child' }); assert.equal(result.outcome, 'completed'); assert.deepEqual(result.conflictFiles, ['file.txt']);
  assert.equal(await git(child, 'rev-parse', 'HEAD'), childHead); assert.deepEqual(await readFile(join(f.cwd, '.git/MERGE_HEAD')), mergeHead); assert.equal(await raw(f.cwd, 'status', '--porcelain=v1', '-z'), status);
  const legacy = await executeProjectGitAction(f.cwd, { type: 'submodule_update', path: 'apps/child' }, undefined, env); assert.equal(legacy.outcome, 'completed'); assert.deepEqual(legacy.conflictFiles, ['file.txt']);
  await assert.rejects(() => f.preview({ operation: 'remove', path: 'apps/child', keepFiles: true }), error => error.code === 'ASTRAGIT_GIT_SUBMODULE_BLOCKED');
});
