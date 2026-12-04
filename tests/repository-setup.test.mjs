import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import childProcess, { execFile } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';
import { PassThrough, Writable } from 'node:stream';
import { promisify } from 'node:util';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { startGitServer } from '../packages/git-server/dist/index.js';
import { createFileSecretStore } from '../packages/git-server/dist/securityCore.js';
import { RepositorySetupService } from '../packages/git-server/dist/repositorySetupService.js';
import { sshPasswordLoginScript } from '../packages/git-server/dist/sshPasswordSessions.js';
import { loadSshWorkbenchBundle } from '../packages/git-server/dist/sshWorkbenchBundle.js';
import { SshWorkbenchConnections } from '../packages/git-server/dist/sshWorkbenchConnection.js';
import { sshFramePrefix, sshProjectGitRequest, writeSshFrame } from '../packages/git-server/dist/sshWorkbenchProtocol.js';
import { ProjectStore } from '../packages/git-server/dist/projectStore.js';
import { resolveSshWorkspaceLocation, setupGitRepository } from '../packages/git-core/dist/index.js';
import { gitRemoteAddressIssue } from '../packages/shared/src/repositorySetup.ts';
import { isSshWorkspacePassword, isSshWorkspacePath } from '../packages/shared/src/sshWorkspace.ts';
import { createDashboardClientLike } from '../apps/desktop/src/renderer/api/clientBootstrap.ts';

const exec = promisify(execFile);
const git = async (cwd, ...args) => (await exec('git', args, { cwd, env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_DIR: undefined, GIT_WORK_TREE: undefined } })).stdout.trim();
async function until(read, done, timeout = 12_000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) { const value = await read(); if (done(value)) return value; await new Promise(resolve => setTimeout(resolve, 20)); }
  throw new Error('Timed out waiting for setup evidence');
}
const finished = job => !['running', 'cancelling'].includes(job.status);

function useSshShell(t) {
  // Keep the production SSH argv and stdin protocol, replacing only the network hop.
  const original = childProcess.execFile;
  const stub = t.mock.method(childProcess, 'execFile', (program, args, options, callback) => {
    if (program !== 'ssh') return original(program, args, options, callback);
    assert.deepEqual(args.slice(-4), ['--', 'dev-box', 'sh', '-s']);
    return original('sh', ['-s'], {
      ...options,
      env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' },
    }, callback);
  });
  syncBuiltinESMExports();
  t.after(() => { stub.mock.restore(); syncBuiltinESMExports(); });
}

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'astragit-repository-setup-'));
  const source = join(root, 'source'); const data = join(root, 'data');
  await mkdir(source); await git(source, 'init', '--initial-branch=main');
  await git(source, 'config', 'user.name', 'Setup Test'); await git(source, 'config', 'user.email', 'setup@astragit.invalid'); await git(source, 'config', 'commit.gpgsign', 'false');
  await writeFile(join(source, 'readme.txt'), 'source data\n'); await git(source, 'add', '.'); await git(source, 'commit', '-m', 'base');
  const server = await startGitServer({ dataDirectory: data, projectRoot: root, apiToken: 'setup-test', secretStore: createFileSecretStore(join(data, 'secrets.json')), codexNativeEnabled: false });
  t.after(async () => { await server.close(); await rm(root, { recursive: true, force: true }); });
  const client = createDashboardClientLike({ baseUrl: server.baseUrl, apiToken: server.apiToken });
  const complete = id => until(() => client.loadRepositorySetup(id), finished);
  return { root, source, data, server, client, complete };
}

test('setup address validation rejects credentials, control characters and executable transport helpers', () => {
  for (const value of ['https://github.com/owner/repo.git', 'git@github.com:owner/repo.git', 'ssh://git@example.invalid/path/repo', '/tmp/local source', 'file:///tmp/local-source']) assert.equal(gitRemoteAddressIssue(value), null, value);
  for (const value of ['ext::sh -c echo', '-u', 'https://host/repo\n--upload-pack=bad', 'ssh://-bad/repo']) assert.equal(gitRemoteAddressIssue(value), 'invalid', value);
  for (const value of ['https://user:password@host/repo', 'https://token@host/repo', 'https://host/repo?token=value']) assert.equal(gitRemoteAddressIssue(value), 'credentials', value);
});

test('SSH workspace resolves the existing checkout through the production shell protocol', async t => {
  useSshShell(t);
  const path = await realpath(new URL('../', import.meta.url));
  const location = { host: 'dev-box', path };
  assert.deepEqual(await resolveSshWorkspaceLocation(location), location);
  await assert.rejects(() => resolveSshWorkspaceLocation({ ...location, path: join(path, 'apps') }),
    error => error.code === 'ASTRAGIT_SSH_WORKSPACE_ROOT_REQUIRED');
});

test('SSH workbench waits for readiness and reuses the authenticated connection for Git', { timeout: 5000 }, async t => {
  const project = { id: 'astragit_ssh_example', name: '远程开发', ssh: { host: 'dev-box', path: 'D:\\开发\\repo' }, createdAt: '', lastOpenedAt: '' };
  const url = `/api/projects/${project.id}/git/workbench/repositories/repo/actions`;
  const call = { kind: 'http', method: 'POST', url, body: { command: { commandId: 'reviewed-checkout' }, input: { type: 'create_branch', branchName: '功能/🧪', baseRef: 'refs/remotes/origin/main', trackRemote: true } } };
  const response = { status: 409, contentType: 'application/json', body: JSON.stringify({ error: 'ASTRAGIT_GIT_CHECKOUT_BLOCKED', affectedFiles: ['开发.txt'] }) };
  const frames = [];
  const handshake = Promise.withResolvers();
  let socket;
  const original = childProcess.spawn;
  const stub = t.mock.method(childProcess, 'spawn', (command, args, options) => {
    if (command !== 'ssh') return original(command, args, options);
    const child = Object.assign(new EventEmitter(), { stdin: new PassThrough(), stdout: new PassThrough(), stderr: new PassThrough() });
    child.kill = () => child.stdin.end();
    const input = createInterface({ input: child.stdin });
    input.once('close', () => { child.stdout.end(); child.stderr.end(); child.emit('close', 0); });
    if (!socket) {
      assert.ok(!args.includes('-S'));
      queueMicrotask(() => {
        child.stderr.write('Permission denied (publickey,password,keyboard-interactive).\n');
        child.stdin.end();
      });
      return child;
    }
    assert.equal(args[args.indexOf('-S') + 1], socket);
    assert.match(args.at(-1), /^node -e "/u);
    assert.ok(!args.at(-1).includes(project.ssh.path));
    input.once('line', script => {
      assert.match(Buffer.from(script, 'base64').toString(), /export async function boot/u);
      child.stdout.write('SSH login banner\r\n');
      void writeSshFrame(child.stdout, { type: 'hello' });
      input.on('line', line => {
        assert.match(line, /^[\x20-\x7e]*$/u);
        const frame = JSON.parse(line.slice(sshFramePrefix.length));
        frames.push(frame);
        if (frames.length === 1) handshake.resolve(() => writeSshFrame(child.stdout, { type: 'ready' }));
        else if (frames.length === 2) void writeSshFrame(child.stdout, { type: 'result', id: frame.id, value: response });
        else child.stdin.end();
      });
    });
    return child;
  });
  syncBuiltinESMExports();
  const connections = new SshWorkbenchConnections(() => socket);
  t.after(async () => { await connections.close(); stub.mock.restore(); syncBuiltinESMExports(); });
  const signal = new AbortController().signal;
  await assert.rejects(connections.prepare(project, signal), error => error.code === 'ASTRAGIT_SSH_WORKSPACE_AUTH_REQUIRED' && error.statusCode === 401);
  socket = '/var/run/astragit-ssh-test';
  let connected = false;
  const ready = connections.prepare(project, signal).then(() => { connected = true; });
  const finishStartup = await handshake.promise;
  assert.equal(connected, false);
  await finishStartup();
  await ready;
  assert.deepEqual(await connections.call(project, call), response);
  assert.deepEqual(frames[0].project, { id: project.id, name: project.name, localPath: project.ssh.path, createdAt: '', lastOpenedAt: '' });
  assert.deepEqual(frames[1].call, call);
  await assert.rejects(connections.call(project, call), error => error.code === 'ASTRAGIT_SSH_WORKSPACE_WRITE_UNKNOWN');
  assert.equal(stub.mock.callCount(), 2);
});

test('SSH workspace registration leaves the project list intact when startup fails', async () => {
  const existing = { id: 'local', name: 'Local', localPath: process.cwd(), createdAt: '', lastOpenedAt: '' };
  const projects = new ProjectStore(fileURLToPath(import.meta.url), existing);
  const failed = new Error('workbench did not start');
  await assert.rejects(projects.createSsh({ host: 'dev-box', path: '/home/dev/repo' }, 'Remote', async project => {
    assert.equal(projects.getById(project.id), undefined);
    throw failed;
  }), error => error === failed);
  assert.deepEqual(projects.list(), [existing]);
});

test('SSH workbench ships the production runtime and scopes routes to the project', async () => {
  const { digest, contents } = await loadSshWorkbenchBundle();
  const compressed = Buffer.from(contents, 'base64');
  assert.equal(createHash('sha256').update(compressed).digest('hex'), digest);
  const files = new Map(JSON.parse(gunzipSync(compressed).toString()).map(([file, data]) => [file, data]));
  const root = 'node_modules/@astragit/git-server';
  for (const file of ['dist/sshWorkbenchProcess.js', 'node_modules/@astragit/git-core/dist/index.js', 'node_modules/fastify/fastify.js']) assert.ok(files.has(`${root}/${file}`));
  assert.ok(files.has('git-flow-avh/manifest.json'));
  assert.equal(sshProjectGitRequest('/api/projects/ssh-project/git/workbench/repositories/repo/actions', 'ssh-project'), true);
  assert.equal(sshProjectGitRequest('/api/projects/ssh-project/git/commit-selection', 'ssh-project'), true);
  assert.equal(sshProjectGitRequest('/api/projects/ssh-project/git/commit-selection/push-targets', 'ssh-project'), true);
  for (const path of [
    '/api/projects/other-project/git/workbench',
    '/api/projects/ssh-project/git/commit-models',
    '/api/projects/ssh-project/git/workbench/../../../../model-connections',
    '/api/projects/ssh-project/git/workbench/%2E%2e/operations',
  ]) assert.equal(sshProjectGitRequest(path, 'ssh-project'), false, path);
});

test('SSH workspace preserves Windows drive paths and byte output across the Windows launcher', async t => {
  const path = "D:\\开发\\team's repo";
  for (const value of [path, 'D:/work/repo', '/home/dev/repo']) assert.equal(isSshWorkspacePath(value), true);
  for (const value of ['D:work\\repo', 'work\\repo', 'D:\\work\nrepo']) assert.equal(isSshWorkspacePath(value), false);

  const responses = [
    { code: 0, text: path + '\0' },
    { code: 255, stderr: 'Permission denied (publickey,password,keyboard-interactive).\r\n' },
  ];
  const sent = [];
  const stub = t.mock.method(childProcess, 'execFile', (program, args, options, callback) => {
    assert.equal(program, 'ssh');
    assert.equal(args[args.indexOf('-S') + 1], '/var/run/astragit-ssh-test');
    const command = args.slice(args.indexOf('--') + 2);
    assert.equal(command[0], 'powershell.exe');
    assert.equal(command.at(-2), '-EncodedCommand');
    assert.ok(command.join(' ').length < 8191);
    assert.match(Buffer.from(command.at(-1), 'base64').toString('utf16le'), /bin\\bash\.exe/u);
    const input = [];
    return {
      stdin: new Writable({
        write(chunk, encoding, done) { input.push(chunk); done(); },
        final(done) {
          sent.push(Buffer.from(Buffer.concat(input).toString('ascii'), 'base64').toString('utf8'));
          const response = responses.shift();
          const bytes = Buffer.from('AstraGit SSH workspace\0' + (response.text ?? ''));
          // Windows login shells can include a banner and translate newlines.
          const output = response.stderr ? Buffer.alloc(0) : Buffer.from([
            'Windows login banner',
            'AstraGit SSH data ' + bytes.subarray(0, 12).toString('base64'),
            'AstraGit SSH data ' + bytes.subarray(12).toString('base64'),
            'AstraGit SSH exit ' + response.code, '',
          ].join('\r\n'));
          const error = response.code ? Object.assign(new Error('Remote exit'), { code: response.code }) : null;
          callback(error, output, Buffer.from(response.stderr ?? ''));
          done();
        },
      }),
    };
  });
  syncBuiltinESMExports();
  t.after(() => { stub.mock.restore(); syncBuiltinESMExports(); });

  const location = { host: 'dev-box', path };
  assert.deepEqual(await resolveSshWorkspaceLocation(location, '/var/run/astragit-ssh-test'), location);
  assert.ok(sent[0].includes("cd -P 'D:/开发/team'\\''s repo'"));
  await assert.rejects(() => resolveSshWorkspaceLocation(location, '/var/run/astragit-ssh-test'), error => error.code === 'ASTRAGIT_SSH_WORKSPACE_AUTH_REQUIRED' && error.statusCode === 401);
});

test('SSH workspace password login sends the password only to the requested host prompt', { skip: !existsSync('/usr/bin/expect') }, async () => {
  // Exercise the production Expect interpreter without an SSH daemon or test files.
  const prelude = String.raw`
rename spawn open_test_pty
proc spawn {args} {
  uplevel #0 [list open_test_pty -noecho /bin/sh -c {printf '%s' "$ASTRAGIT_TEST_SSH_PROMPT"; IFS= read -r unused}]
}
rename send real_send
proc send {mode password} {
  if {$mode ne "--" || $password ne "$::env(ASTRAGIT_TEST_SSH_PASSWORD)\r"} { exit 91 }
  exit 0
}
`;
  const password = " word $'雪 ";
  assert.equal(isSshWorkspacePassword(password), true);
  assert.equal(isSshWorkspacePassword('two\nlines'), false);

  const attempt = prompt => new Promise(resolve => {
    const child = execFile('/usr/bin/expect', ['-N', '-n', '-c', prelude + sshPasswordLoginScript], {
      timeout: 2_000,
      env: {
        ...process.env, ASTRAGIT_SSH_SESSION_HOST: 'dev.example', ASTRAGIT_SSH_SESSION_SOCKET: 'unused',
        ASTRAGIT_SSH_PASSWORD_TARGET: 'dev@dev.example', ASTRAGIT_TEST_SSH_PROMPT: prompt,
        ASTRAGIT_TEST_SSH_PASSWORD: password,
      },
    }, (error, stdout, stderr) => resolve({ code: error?.code ?? 0, stdout, stderr }));
    child.stdin.end(password + '\n', 'utf8');
  });
  assert.deepEqual(await attempt("dev@dev.example's password: "), { code: 0, stdout: 'password\n', stderr: '' });
  assert.deepEqual(await attempt("dev@jump.example's password: "), { code: 14, stdout: '', stderr: '' });
  assert.deepEqual(await attempt('Host key verification failed.'), { code: 12, stdout: '', stderr: '' });
});

test('HTTP clone supports selected branch and shallow history, opens a real workbench and never replays an existing job', async t => {
  const f = await fixture(t);
  await git(f.source, 'switch', '-c', 'feature/setup'); await writeFile(join(f.source, 'readme.txt'), 'feature data\n'); await git(f.source, 'add', '.'); await git(f.source, 'commit', '-m', 'feature');
  const input = { requestId: randomUUID(), kind: 'clone', localPath: join(f.root, 'cloned repository'), source: `file://${f.source}`, branch: 'feature/setup', depth: 1, name: 'Cloned fixture' };
  const started = await f.client.startRepositorySetup(input); assert.equal(started.id, input.requestId);
  const job = await f.complete(started.id); assert.equal(job.status, 'completed'); assert.ok(job.projectId);
  assert.equal(await git(job.localPath, 'branch', '--show-current'), 'feature/setup'); assert.equal(await git(job.localPath, 'rev-parse', '--is-shallow-repository'), 'true');
  assert.equal(await readFile(join(job.localPath, 'readme.txt'), 'utf8'), 'feature data\n');
  assert.equal((await f.client.loadProjectGitWorkbench(job.projectId)).repositories[0].snapshot.branch, 'feature/setup');
  assert.equal((await f.client.startRepositorySetup(input)).status, 'completed');
  assert.equal((await f.client.loadProjects()).filter(project => project.localPath === job.localPath).length, 1);
  await assert.rejects(() => f.client.startRepositorySetup({ ...input, branch: 'main' }), error => error.error === 'ASTRAGIT_REPOSITORY_SETUP_CONFLICT');
});

test('initializing retains source files without staging/committing and refuses to reinitialize an existing repository', async t => {
  const f = await fixture(t); const destination = join(f.root, 'existing code'); await mkdir(destination); await writeFile(join(destination, 'keep.txt'), 'must survive\n');
  const input = { requestId: randomUUID(), kind: 'init', localPath: destination, branch: 'feature/start' };
  await f.client.startRepositorySetup(input); const job = await f.complete(input.requestId); assert.equal(job.status, 'completed');
  assert.equal(await git(destination, 'branch', '--show-current'), 'feature/start'); assert.equal(await git(destination, 'status', '--porcelain'), '?? keep.txt');
  await assert.rejects(() => git(destination, 'rev-parse', '--verify', 'HEAD'));
  const config = await readFile(join(destination, '.git/config'), 'utf8');
  const duplicate = { ...input, requestId: randomUUID(), branch: 'changed' }; await f.client.startRepositorySetup(duplicate);
  const refused = await f.complete(duplicate.requestId); assert.equal(refused.status, 'failed'); assert.equal(refused.error.code, 'ASTRAGIT_REPOSITORY_ALREADY_INITIALIZED');
  assert.equal(await readFile(join(destination, '.git/config'), 'utf8'), config); assert.equal(await readFile(join(destination, 'keep.txt'), 'utf8'), 'must survive\n');
});

test('clone refuses nonempty targets and invalid options before changing destination files', async t => {
  const f = await fixture(t); const destination = join(f.root, 'keep'); await mkdir(destination); await writeFile(join(destination, 'important.txt'), 'keep');
  const input = { requestId: randomUUID(), kind: 'clone', source: f.source, localPath: destination };
  await f.client.startRepositorySetup(input); const refused = await f.complete(input.requestId);
  assert.equal(refused.error.code, 'ASTRAGIT_CLONE_DESTINATION_NOT_EMPTY'); assert.equal(await readFile(join(destination, 'important.txt'), 'utf8'), 'keep');
  const invalid = { ...input, requestId: randomUUID(), localPath: join(f.root, 'invalid'), source: 'https://token:password@host/repo' };
  await f.client.startRepositorySetup(invalid); assert.equal((await f.complete(invalid.requestId)).error.code, 'ASTRAGIT_GIT_REMOTE_CREDENTIALS_IN_URL');
  await assert.rejects(() => readFile(join(invalid.localPath, '.git/config')));
});

test('cancelling a real pending Git HTTP clone stops it, retains the job and does not replay on reconnect', async t => {
  const f = await fixture(t); let requests = 0;
  const remote = createServer(() => { requests += 1; });
  await new Promise(resolve => remote.listen(0, '127.0.0.1', resolve));
  t.after(async () => { remote.closeAllConnections(); await new Promise(resolve => remote.close(resolve)); });
  const input = { requestId: randomUUID(), kind: 'clone', source: `http://127.0.0.1:${remote.address().port}/repo.git`, localPath: join(f.root, 'pending') };
  await f.client.startRepositorySetup(input); await until(async () => requests, count => count > 0);
  assert.equal(f.server.hasActiveRepositorySetup(), true);
  assert.equal((await f.client.startRepositorySetup(input)).id, input.requestId);
  const other = { ...input, requestId: randomUUID() }; await f.client.startRepositorySetup(other);
  assert.equal((await f.complete(other.requestId)).error.code, 'ASTRAGIT_BUSY');
  await f.client.cancelRepositorySetup(input.requestId); const stopped = await f.complete(input.requestId);
  assert.equal(stopped.status, 'cancelled'); assert.equal(stopped.projectId, undefined);
  await until(async () => f.server.hasActiveRepositorySetup(), value => value === false);
  assert.equal((await f.client.startRepositorySetup(input)).status, 'cancelled'); assert.equal(requests, 1);
});

test('a previous running job becomes unconfirmed after restart and is never automatically restarted', async t => {
  const f = await fixture(t); const isolatedData = join(f.root, 'recovery-data'); await mkdir(isolatedData);
  const id = randomUUID(); const destination = join(f.root, 'incomplete'); await mkdir(destination); await writeFile(join(destination, 'partial.txt'), 'preserve');
  await writeFile(join(isolatedData, 'repository-setup-jobs.json'), JSON.stringify([{ id, kind: 'clone', localPath: destination, status: 'running', output: '', startedAt: new Date().toISOString(), fingerprint: 'a'.repeat(64) }]));
  const service = new RepositorySetupService(isolatedData, new ProjectStore(isolatedData)); t.after(() => service.close());
  assert.equal(service.get(id).status, 'interrupted'); assert.equal(service.get(id).error.code, 'ASTRAGIT_REPOSITORY_SETUP_INTERRUPTED');
  assert.equal(await readFile(join(destination, 'partial.txt'), 'utf8'), 'preserve'); assert.equal(new ProjectStore(isolatedData).list().length, 0);
});

test('pruning recent setup logs retains old job identities so a delayed request cannot run Git again', async t => {
  const f = await fixture(t); const data = join(f.root, 'history-data'); await mkdir(data);
  const old = { requestId: randomUUID(), kind: 'init', localPath: join(f.root, 'previously-deleted-destination'), name: '', source: '', branch: '', recursive: false };
  const fingerprint = createHash('sha256').update(JSON.stringify(old)).digest('hex');
  const record = { id: old.requestId, kind: 'init', localPath: old.localPath, status: 'completed', output: 'old output', startedAt: new Date().toISOString(), projectId: 'previous-project', fingerprint };
  const previous = Array.from({ length: 99 }, () => ({ ...record, id: randomUUID() }));
  await writeFile(join(data, 'repository-setup-jobs.json'), JSON.stringify([...previous, record]));
  const service = new RepositorySetupService(data, new ProjectStore(data)); t.after(() => service.close());
  const next = { requestId: randomUUID(), kind: 'init', localPath: join(f.root, 'new-setup') }; service.start(next);
  await until(async () => service.get(next.requestId), finished);
  assert.equal(service.list().length, 100); assert.ok(!service.list().some(job => job.id === old.requestId));
  assert.equal(service.start(old).projectId, 'previous-project'); assert.equal(service.get(old.requestId).output, '');
  await assert.rejects(() => readFile(join(old.localPath, '.git/config')));
  await service.close();
  const reopened = new RepositorySetupService(data, new ProjectStore(data)); t.after(() => reopened.close());
  assert.equal(reopened.start(old).status, 'completed'); assert.equal(reopened.isBusy(), false);
});

test('setup clears inherited Git destination variables so initialization cannot target another repository', async t => {
  const f = await fixture(t); const before = await git(f.source, 'rev-parse', 'HEAD');
  const original = process.env.GIT_DIR; process.env.GIT_DIR = join(f.source, '.git');
  t.after(() => { if (original === undefined) delete process.env.GIT_DIR; else process.env.GIT_DIR = original; });
  const destination = join(f.root, 'clean destination');
  await setupGitRepository({ requestId: randomUUID(), kind: 'init', localPath: destination, branch: 'new-main' });
  assert.equal(await git(destination, 'branch', '--show-current'), 'new-main'); assert.equal(await git(f.source, 'rev-parse', 'HEAD'), before);
});
