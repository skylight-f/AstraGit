import assert from 'node:assert/strict';
import { chmod, cp, mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { ArtifactStore, AstraGitDatabase, CommandDeliveryRepository, DatabaseSchemaFenceError, SettingRepository, createAstraGitDatabase } from '../packages/storage/dist/index.js';
import { canonicalCommandInputJson, commandEnvelopeSchemaGeneration } from '../packages/shared/dist/index.js';
import { createHash } from 'node:crypto';
import { GitCommandApplication } from '../packages/git-server/dist/gitCommandApplication.js';
import { createCodexAppServerManager } from '../packages/ai-runtime/dist/index.js';

test('SQLite without transaction getters preserves savepoints and detects automatic rollback', async t => {
  const native = new DatabaseSync(':memory:');
  const db = new AstraGitDatabase({
    exec: native.exec.bind(native),
    prepare: native.prepare.bind(native),
    close: native.close.bind(native),
  });
  t.after(() => db.close());
  db.execute('CREATE TABLE receipt (id TEXT PRIMARY KEY)');
  let committed = 0;
  db.execute('INSERT INTO receipt VALUES (?)', ['kept']);
  db.afterCommit(() => { committed += 1; });
  assert.throws(() => db.transaction(() => {
    db.execute('INSERT INTO receipt VALUES (?)', ['discarded']);
    throw new Error('abort savepoint');
  }), /abort savepoint/u);
  assert.equal(committed, 0);
  await db.save();
  assert.equal(committed, 1);
  assert.throws(() => db.durableTransactionSync(() => {
    db.execute('INSERT INTO receipt VALUES (?)', ['rolled back']);
    db.execute('INSERT OR ROLLBACK INTO receipt VALUES (?)', ['kept']);
  }), /UNIQUE constraint failed/u);
  assert.deepEqual(db.select('SELECT id FROM receipt').map(row => row.id), ['kept']);
  db.durableTransactionSync(() => db.execute('INSERT INTO receipt VALUES (?)', ['next']));
  assert.deepEqual(db.select('SELECT id FROM receipt ORDER BY id').map(row => row.id), ['kept', 'next']);
});

test('AstraGit initializes its own schema and preserves settings across restart', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'astragit-storage-'));
  let db;
  t.after(async () => { await db?.close(); await rm(root, { recursive: true, force: true }); });
  const file = join(root, 'git-app.db');
  db = await createAstraGitDatabase(file);
  const tables = db.select("SELECT name FROM sqlite_master WHERE type = 'table'").map((table) => table.name);
  assert.ok(tables.includes('settings') && tables.includes('command_inbox') && tables.includes('artifact_objects'));
  assert.ok(!tables.some((name) => /^(?:projects|tasks|conversations|digital_employees)$/u.test(name)));
  const settings = new SettingRepository(db);
  settings.setJson('models.connections', [{ id: 'own_connection', name: 'AstraGit model' }]);
  await db.save();
  await db.close();
  db = await createAstraGitDatabase(file);
  assert.equal(new SettingRepository(db).getJson('models.connections')[0].name, 'AstraGit model');
  const other = await createAstraGitDatabase(join(root, 'other-app', 'git-app.db'));
  try {
    assert.equal(new SettingRepository(other).getJson('models.connections'), undefined);
  } finally {
    await other.close();
  }
});

function installLegacySchemaLedgerFence(dbFile) {
  const native = new DatabaseSync(dbFile);
  try {
    native.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        migration_id TEXT PRIMARY KEY, description TEXT NOT NULL, checksum TEXT NOT NULL, applied_at TEXT NOT NULL
      );
      CREATE TABLE conversation_legacy_write_fence (singleton INTEGER PRIMARY KEY, current_writer_open INTEGER NOT NULL);
      INSERT INTO conversation_legacy_write_fence (singleton, current_writer_open) VALUES (1, 0);
      CREATE TRIGGER reject_legacy_schema_migrations_insert BEFORE INSERT ON schema_migrations
      WHEN (SELECT current_writer_open FROM conversation_legacy_write_fence WHERE singleton = 1) = 0
      BEGIN SELECT RAISE(ABORT, 'ZEUS_DOWNGRADE_REQUIRES_SAFE_ROLLBACK_DATABASE'); END;
    `);
  } finally {
    native.close();
  }
}

test('reopening a ledger fenced by another writer does not rewrite recorded migrations', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'astragit-fenced-'));
  let db;
  t.after(async () => { await db?.close(); await rm(root, { recursive: true, force: true }); });
  const file = join(root, 'git-app.db');
  db = await createAstraGitDatabase(file);
  await db.close();
  installLegacySchemaLedgerFence(file);
  db = await createAstraGitDatabase(file);
  const settings = new SettingRepository(db);
  settings.setJson('models.connections', [{ id: 'fenced_connection', name: 'AstraGit model' }]);
  await db.save();
  assert.equal(settings.getJson('models.connections')[0].name, 'AstraGit model');
  const probe = new DatabaseSync(file);
  try {
    assert.throws(
      () => probe.prepare(`INSERT INTO schema_migrations (migration_id, description, checksum, applied_at) VALUES ('probe', 'probe', 'probe', 'probe')`).run(),
      /ZEUS_DOWNGRADE_REQUIRES_SAFE_ROLLBACK_DATABASE/u,
    );
  } finally {
    probe.close();
  }
});

test('a fenced schema ledger reports an actionable error when a new migration must be recorded', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'astragit-fenced-new-'));
  let db;
  t.after(async () => { await db?.close(); await rm(root, { recursive: true, force: true }); });
  const file = join(root, 'git-app.db');
  installLegacySchemaLedgerFence(file);
  await assert.rejects(() => createAstraGitDatabase(file), (error) => {
    assert.ok(error instanceof DatabaseSchemaFenceError);
    assert.equal(error.code, 'ASTRAGIT_STORAGE_SCHEMA_FENCED');
    assert.match(error.message, /数据目录/u);
    assert.match(String(error.cause?.message ?? ''), /ZEUS_DOWNGRADE_REQUIRES_SAFE_ROLLBACK_DATABASE/u);
    return true;
  });
});

test('savepoint and durable rollback discard writes and commit notifications', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'astragit-transactions-'));
  const db = await createAstraGitDatabase(join(root, 'git-app.db'));
  t.after(async () => { await db.close(); await rm(root, { recursive: true, force: true }); });
  const settings = new SettingRepository(db);
  let notifications = 0;
  settings.setJson('outer', 'preserved');
  db.afterCommit(() => { notifications += 1; });
  assert.throws(() => db.transaction(() => {
    settings.setJson('inner', 'discarded');
    db.afterCommit(() => { notifications += 100; });
    throw new Error('Savepoint failed');
  }), /Savepoint failed/u);
  assert.equal(notifications, 0);
  await db.save();
  assert.equal(notifications, 1);
  assert.equal(settings.getJson('inner'), undefined);
  assert.equal(settings.getJson('outer'), 'preserved');
  assert.throws(() => db.durableTransactionSync(() => {
    settings.setJson('durable', 'discarded');
    db.afterCommit(() => { notifications += 100; });
    throw new Error('Durable operation failed');
  }), /Durable operation failed/u);
  assert.equal(settings.getJson('durable'), undefined);
  assert.equal(notifications, 1);
  db.durableTransactionSync(() => db.commitCriticalFactSync(() => settings.setJson('durable', 'committed')));
  assert.equal(settings.getJson('durable'), 'committed');
});

for (const generation of [commandEnvelopeSchemaGeneration, 'zeus-command-envelope-v1']) {
  test(`accepted ${generation} commands replay after restart without repeating the side effect`, async (t) => {
    const root = await mkdtemp(join(tmpdir(), 'astragit-command-replay-'));
    let db;
    t.after(async () => { await db?.close(); await rm(root, { recursive: true, force: true }); });
    async function application() {
      db = await createAstraGitDatabase(join(root, 'git-app.db'));
      const artifacts = new ArtifactStore(db, join(root, 'artifacts'));
      await artifacts.initialize();
      return new GitCommandApplication({ db, artifacts, deliveries: new CommandDeliveryRepository(db), redactSensitiveText: (text) => ({ text }), now: () => new Date() });
    }
    const input = { projectId: 'own_project', value: 'test' };
    const inputSha256 = createHash('sha256').update(canonicalCommandInputJson(input)).digest('hex');
    const request = {
      command: {
        schemaGeneration: generation,
        commandId: 'astragit_test_command', commandType: 'git.operation.execute',
        actor: { kind: 'local_api', id: 'astragit-test' },
        scope: { kind: 'git_repository', id: 'own_repository' }, expectedRevision: null,
        idempotencyKey: 'git.operation.execute:own_operation', issuedAt: new Date().toISOString(),
        payload: { operationIdentity: 'own_operation', inputSha256 },
      }, input,
    };
    let effects = 0;
    let app = await application();
    const execute = () => app.executeExternal({
      parsed: app.parse({ value: request, commandType: 'git.operation.execute', scopeKind: 'git_repository', expectedScopeId: () => 'own_repository' }),
      destinationId: 'git', resourceId: 'own_repository', externalOperationId: 'own_operation',
      invoke: async () => { effects += 1; return { message: 'saved' }; },
      mutateAcceptedBusinessState: () => {},
    });
    assert.equal((await execute()).replayed, false);
    await db.close();
    app = await application();
    const replay = await execute();
    assert.equal(replay.replayed, true);
    assert.deepEqual(replay.result, { message: 'saved' });
    assert.equal(effects, 1);
  });
}

test('Codex cannot fall back to an inherited data directory', () => {
  assert.throws(() => createCodexAppServerManager({ codexHome: '' }), { code: 'ASTRAGIT_CODEX_HOME_INVALID' });
  assert.throws(() => createCodexAppServerManager({ codexHome: 'relative-home' }), { code: 'ASTRAGIT_CODEX_HOME_INVALID' });
});

test('Codex starts a CLI handshake with a new, independent home and AstraGit identity', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'astragit-codex-startup-'));
  const home = join(root, 'brand-new-home');
  const command = join(root, 'codex-test');
  await cp(new URL('./fixtures/codex-app-server.mjs', import.meta.url), command);
  await chmod(command, 0o755);
  const manager = createCodexAppServerManager({ codexHome: home, lightweightGeneration: true, runtimeEnvironment: { PATH: process.env.PATH ?? '', ASTRAGIT_CODEX_TEST_SIGNED_IN: '1' } });
  t.after(async () => { await manager.close(); await rm(root, { recursive: true, force: true }); });
  const capabilities = await manager.ensureReady({ commandPath: command });
  assert.deepEqual(capabilities.supportedModels, ['codex-test']);
  assert.equal((await stat(home)).mode & 0o777, 0o700);
  assert.equal(JSON.parse(await readFile(join(home, 'client-info.json'), 'utf8')).name, 'astragit');
  const account = await manager.readAccount();
  assert.equal(account.signedIn, true);
  assert.equal(account.requiresOpenaiAuth, true);
  const updated = await manager.readModels();
  assert.equal(updated.generationId, capabilities.generationId);
  assert.deepEqual(updated.supportedModels, ['codex-new']);
  await assert.rejects(manager.refreshModels(), { code: 'ASTRAGIT_CODEX_MODEL_SYNC_FAILED' });
});


test('active Git command coalescing validates the complete envelope and addressed destination', async t => {
  const root = await mkdtemp(join(tmpdir(), 'astragit-command-address-')); const db = await createAstraGitDatabase(join(root, 'git-app.db')); t.after(async () => { await db.close(); await rm(root, { recursive: true, force: true }); }); const artifacts = new ArtifactStore(db, join(root, 'artifacts')); await artifacts.initialize(); const app = new GitCommandApplication({ db, artifacts, deliveries: new CommandDeliveryRepository(db), redactSensitiveText: text => ({ text }), now: () => new Date() });
  const input = { action: 'fixture' }; const sha = createHash('sha256').update(canonicalCommandInputJson(input)).digest('hex'); const body = { command: { schemaGeneration: commandEnvelopeSchemaGeneration, commandId: 'command_address_fixture', commandType: 'git.operation.execute', actor: { kind: 'local_api', id: 'first-actor' }, scope: { kind: 'git_repository', id: 'repository' }, expectedRevision: null, idempotencyKey: 'address-fixture', issuedAt: new Date().toISOString(), payload: { operationIdentity: 'operation-fixture', inputSha256: sha } }, input };
  const parse = value => app.parse({ value, commandType: 'git.operation.execute', scopeKind: 'git_repository', expectedScopeId: () => 'repository' }); let release; let started; const began = new Promise(resolve => { started = resolve; }); const hold = new Promise(resolve => { release = resolve; }); let calls = 0; const invoke = async () => { calls++; started(); await hold; return { done: true }; }; const base = { parsed: parse(body), destinationId: 'first-destination', resourceId: 'first-resource', externalOperationId: 'first-operation', invoke, mutateAcceptedBusinessState: () => {} };
  const first = app.executeExternal(base); await began; const identical = app.executeExternal(base);
  try { const different = structuredClone(body); different.command.actor.id = 'second-actor'; await assert.rejects(() => app.executeExternal({ ...base, parsed: parse(different) }), error => error.code === 'ASTRAGIT_COMMAND_DELIVERY_IDEMPOTENCY_CONFLICT'); await assert.rejects(() => app.executeExternal({ ...base, resourceId: 'second-resource' }), error => error.code === 'ASTRAGIT_COMMAND_DELIVERY_REPLAY_BLOCKED'); } finally { release(); }
  assert.deepEqual((await first).result, { done: true }); assert.deepEqual((await identical).result, { done: true }); assert.equal(calls, 1);
  for (const changed of [{ destinationId: 'second-destination' }, { resourceId: 'second-resource' }, { externalOperationId: 'second-operation' }]) await assert.rejects(() => app.executeExternal({ ...base, ...changed }), error => error.code === 'ASTRAGIT_COMMAND_INVALID'); assert.equal(calls, 1); assert.equal((await app.executeExternal(base)).replayed, true);
});
