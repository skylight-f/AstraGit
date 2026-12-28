import { lstat, realpath } from 'node:fs/promises';
import { isAbsolute, resolve } from 'node:path';
import { GitHistoryReader } from './gitFileHistory.js';
import type { GitRepositoryContext, GitStatusSummary, GitWorktreeEntry } from './index.js';

type Runtime = { signal?: AbortSignal; env?: NodeJS.ProcessEnv };
type GitReadError = { code?: string; details?: string; stderr?: string; message?: string };
const shaPattern = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u;
const failure = (code: string, message: string, cause?: unknown) => Object.assign(new Error(message), { code, operationStage: 'read', ...(cause ? { cause } : {}) });
const removeOutputNewline = (text: string) => text.replace(/\r?\n$/u, '');
export const worktreeStatusArgs = ['status', '--porcelain=v1', '-z', '--untracked-files=all', '--ignore-submodules=none'];

function gitReadErrorDetail(error: unknown) {
  const value = error as GitReadError | undefined;
  return value?.stderr ?? value?.details ?? value?.message ?? '';
}

export function gitIndexCorruptionError(error: unknown) {
  if (/index file (?:smaller than expected|corrupt)|(?:bad|invalid) (?:index|signature)|index.*signature/u.test(gitReadErrorDetail(error))) {
    return failure('ASTRAGIT_GIT_INDEX_CORRUPT', '无法读取 Git 暂存区，索引可能已损坏。请保留工作区文件并检查 Git 详情。', error);
  }
  return undefined;
}

function stateFailure(error: unknown, runtime: Runtime) {
  const value = error as GitReadError;
  if (runtime.signal?.aborted || value.code === 'ASTRAGIT_CANCELLED') return error;
  if (value.code?.startsWith('ASTRAGIT_GIT_STATE_') || value.code === 'ASTRAGIT_GIT_INDEX_CORRUPT') return error;
  const indexError = gitIndexCorruptionError(error);
  if (indexError) return indexError;
  const detail = gitReadErrorDetail(error);
  if (value.code === 'ASTRAGIT_GIT_FILE_HISTORY_TOO_LARGE') return failure('ASTRAGIT_GIT_STATE_TOO_LARGE', 'Git 状态或引用清单超过读取范围，未返回不完整的仓库状态。', error);
  if (value.code === 'ASTRAGIT_GIT_FILE_HISTORY_TIMEOUT') return failure('ASTRAGIT_GIT_STATE_TIMEOUT', '读取 Git 仓库状态超时，请重新载入。', error);
  if (value.code === 'EACCES' || value.code === 'EPERM' || /Permission denied|Operation not permitted/u.test(detail)) return failure('ASTRAGIT_GIT_STATE_ACCESS_DENIED', '无法访问仓库目录或 Git 元数据，请检查访问权限。', error);
  if (/detected dubious ownership in repository/u.test(detail)) return failure('ASTRAGIT_GIT_STATE_OWNERSHIP', 'Git 拒绝读取此仓库的所有权，请先核对目录归属与 Git 详情。', error);
  if (value.code === 'ENOENT') return failure('ASTRAGIT_GIT_EXECUTABLE_MISSING', '找不到 Git 程序，请检查安装和程序路径。', error);
  return failure('ASTRAGIT_GIT_STATE_READ_FAILED', '无法完整读取仓库状态、分支或引用，请重新载入并检查 Git 详情。', error);
}

function decode(bytes: Buffer) {
  try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes); }
  catch (error) { throw failure('ASTRAGIT_GIT_STATE_ENCODING', '仓库路径、引用或提交元数据不是有效 UTF-8，无法完整显示。', error); }
}

async function text(reader: GitHistoryReader, args: string[], missingExit = false) {
  try { return decode(await reader.run(args)); }
  catch (error) {
    if (missingExit && (error as { exitCode?: number }).exitCode === 1) return '';
    throw stateFailure(error, reader.runtime);
  }
}

/** Null is reserved for an existing ordinary folder or a bare repository. */
async function repositoryLocation(cwd: string, runtime: Runtime, ref?: string) {
  runtime.signal?.throwIfAborted();
  let directory: string;
  try {
    directory = await realpath(cwd);
    if (!(await lstat(directory)).isDirectory()) throw failure('ASTRAGIT_GIT_STATE_LOCATION', '所选仓库位置不是目录，请重新选择。');
  } catch (error) {
    if ((error as { code?: string }).code === 'ENOENT') throw failure('ASTRAGIT_GIT_STATE_LOCATION', '仓库目录已移动或不存在，请重新选择实际目录。', error);
    throw stateFailure(error, runtime);
  }
  const reader = new GitHistoryReader(directory, runtime);
  let root: string;
  let revision: string | undefined;
  try {
    if (ref && ref.length <= 4096) {
      try { ({ root, revision } = await reader.rootAndRevision(ref, decode)); }
      catch (error) {
        if ((error as { exitCode?: number }).exitCode !== 1) throw error;
        // The top level is still needed for an unborn HEAD or an invalid revision.
        root = removeOutputNewline(await text(reader, ['rev-parse', '--show-toplevel']));
      }
    } else root = removeOutputNewline(decode(await reader.run(['rev-parse', '--show-toplevel'])));
  }
  catch (error) {
    const candidate = error as { exitCode?: number; stderr?: string };
    if (candidate.exitCode === 128 && /^fatal: (?:not a git repository \(or any of the parent directories\)|this operation must be run in a work tree)/mu.test(candidate.stderr ?? '')) return null;
    throw stateFailure(error, runtime);
  }
  if (!isAbsolute(root)) throw failure('ASTRAGIT_GIT_STATE_READ_FAILED', 'Git 未返回完整的仓库根目录。');
  return { root, revision };
}

async function repositoryReader(cwd: string, runtime: Runtime) {
  const location = await repositoryLocation(cwd, runtime);
  return location ? new GitHistoryReader(location.root, runtime) : null;
}

export async function readRepositoryRevision(cwd: string, runtime: Runtime, ref = 'HEAD') {
  const location = await repositoryLocation(cwd, runtime, ref);
  return location && { root: await realpath(location.root), revision: location.revision };
}

export async function readRepositoryRoot(cwd: string, runtime: Runtime): Promise<string | null> {
  const reader = await repositoryReader(cwd, runtime);
  return reader ? realpath(reader.cwd) : null;
}

async function identity(reader: GitHistoryReader) {
  const [symbolic, head] = await Promise.all([
    text(reader, ['symbolic-ref', '--quiet', 'HEAD'], true),
    text(reader, ['rev-parse', '--verify', '--quiet', 'HEAD'], true),
  ]);
  const ref = removeOutputNewline(symbolic);
  if (ref && !ref.startsWith('refs/heads/')) throw failure('ASTRAGIT_GIT_STATE_READ_FAILED', '当前 HEAD 没有指向本地分支，请检查 Git 详情。');
  const branch = ref ? ref.slice('refs/heads/'.length) : '';
  const headSha = head.trim();
  if (headSha) {
    if (!shaPattern.test(headSha)) throw failure('ASTRAGIT_GIT_STATE_READ_FAILED', 'Git 未返回有效的当前提交。');
    await text(reader, ['cat-file', '-e', `${headSha}^{commit}`]);
  } else {
    if (!branch) throw failure('ASTRAGIT_GIT_STATE_READ_FAILED', '当前 HEAD 无法解析为提交或尚未创建的本地分支。');
    const path = removeOutputNewline(await text(reader, ['rev-parse', '--git-path', ref]));
    const entry = await lstat(resolve(reader.cwd, path)).catch(error => { if (error.code === 'ENOENT') return null; throw stateFailure(error, reader.runtime); });
    if (entry) throw failure('ASTRAGIT_GIT_STATE_READ_FAILED', '当前分支引用存在但无法读取，不能当作尚无提交的新仓库。');
  }
  return { branch: branch || 'detached', detached: !branch, headSha };
}

function worktrees(output: string): GitWorktreeEntry[] {
  if (output && !output.endsWith('\0')) throw failure('ASTRAGIT_GIT_STATE_READ_FAILED', 'Git worktree 清单不完整，请重新载入。');
  const entries: GitWorktreeEntry[] = []; let current: GitWorktreeEntry | null = null;
  const finish = () => {
    if (!current) return;
    if (!isAbsolute(current.path) || (!current.bare && !shaPattern.test(current.headSha))) throw failure('ASTRAGIT_GIT_STATE_READ_FAILED', 'Git worktree 身份不完整，请检查工作区元数据。');
    entries.push(current); current = null;
  };
  for (const field of output.split('\0')) {
    if (!field) { finish(); continue; }
    if (field.startsWith('worktree ')) { finish(); current = { path: field.slice(9), headSha: '', branch: null, bare: false, detached: false, locked: false, prunable: false }; }
    else if (!current) throw failure('ASTRAGIT_GIT_STATE_READ_FAILED', 'Git worktree 记录缺少所属目录。');
    else if (field.startsWith('HEAD ')) current.headSha = field.slice(5);
    else if (field.startsWith('branch refs/heads/')) current.branch = field.slice(18);
    else if (field === 'bare') current.bare = true;
    else if (field === 'detached') current.detached = true;
    else if (field === 'locked' || field.startsWith('locked ')) current.locked = true;
    else if (field === 'prunable' || field.startsWith('prunable ')) current.prunable = true;
  }
  finish();
  return entries;
}

export async function readRepositoryContext(cwd: string, runtime: Runtime): Promise<GitRepositoryContext> {
  const reader = await repositoryReader(cwd, runtime);
  if (!reader) return { isRepository: false, topLevel: '', branch: '', detached: false, headSha: '', localBranches: [], remoteBranches: [], remotes: [], worktrees: [] };
  return (await readContext(reader, false)).context;
}

/** The snapshot caller has resolved the worktree root and needs tracking data for the same refs. */
export function readSnapshotContext(root: string, runtime: Runtime, headSha: string | undefined) {
  return readContext(new GitHistoryReader(root, runtime), true, headSha);
}

function parseRemoteUrls(output: string) {
  const urls = new Map<string, { fetch: string; push: string[] }>();
  for (const line of output.split('\n')) {
    if (!line) continue;
    const match = /^([^\t\r]+)\t([^\t\r]+) \((fetch|push)\)$/u.exec(line);
    // Partial clones and nonstandard output still use remote get-url.
    if (!match) return;
    const [, name, url, direction] = match;
    const entry = urls.get(name!);
    if (direction === 'fetch' && !entry) urls.set(name!, { fetch: url!, push: [] });
    else if (direction === 'push' && entry) entry.push.push(url!);
    else return;
  }
  if ([...urls.values()].every(entry => entry.push.length)) return urls;
}

async function readRemotes(reader: GitHistoryReader, includeUrls: boolean) {
  if (includeUrls) {
    const output = await text(reader, ['remote', '-v']).catch(error => {
      if (reader.runtime.signal?.aborted) throw error;
      return null;
    });
    const urls = output === null ? undefined : parseRemoteUrls(output);
    if (urls) return { names: [...urls.keys()], urls };
  }
  return { names: (await text(reader, ['remote'])).split('\n').filter(Boolean), urls: undefined };
}

async function readContext(reader: GitHistoryReader, tracking: boolean, headSha?: string) {
  const format = '%(refname)%09%(symref)' + (tracking
    ? '%09%(upstream:short)%09%(upstream:track)%09%(objectname)%09%(upstream)%09%(upstream:remotename)%09%(upstream:remoteref)'
    : '');
  const [verified, refs, remotes, worktreeList] = await Promise.all([
    headSha ? null : identity(reader),
    text(reader, ['for-each-ref', `--format=${format}`, 'refs/heads/', 'refs/remotes/']),
    readRemotes(reader, tracking),
    text(reader, ['worktree', 'list', '--porcelain', '-z']),
  ]);
  const entries = worktrees(worktreeList);
  // An absorbed submodule can report its Git directory rather than the checkout
  // path. A single worktree with the verified commit is still unambiguous.
  const active = headSha && entries.find(entry => (entry.path === reader.cwd || entries.length === 1) && entry.headSha === headSha);
  // The verified HEAD and worktree record must agree. Recheck if the checkout raced this read.
  const current = verified ?? (active && (active.branch || active.detached)
    ? { headSha: active.headSha, branch: active.branch || 'detached', detached: active.detached }
    : await identity(reader));
  const localBranches: string[] = [];
  const remoteBranches: string[] = [];
  for (const line of refs.split('\n')) {
    const [ref, symbolic] = line.split('\t', 2);
    if (ref?.startsWith('refs/heads/')) localBranches.push(ref.slice(11));
    if (ref?.startsWith('refs/remotes/') && !(symbolic && ref.endsWith('/HEAD'))) remoteBranches.push(ref.slice(13));
  }
  const context: GitRepositoryContext = {
    isRepository: true, topLevel: reader.cwd, ...current, localBranches, remoteBranches,
    remotes: remotes.names, worktrees: entries,
  };
  return { context, refs, urls: remotes.urls };
}

export async function readRepositoryStatus(cwd: string, runtime: Runtime) {
  const reader = await repositoryReader(cwd, runtime);
  if (!reader) return null;
  const current = await identity(reader);
  const [porcelain, remotes, recent] = await Promise.all([
    text(reader, worktreeStatusArgs),
    text(reader, ['for-each-ref', '--format=%(refname:short)', 'refs/remotes']),
    current.headSha ? text(reader, ['log', '-n', '5', '--pretty=format:%H%x1f%h%x1f%s%x1f%an%x1f%aI%x1f%P', current.headSha]) : Promise.resolve(''),
  ]);
  return { branch: current.branch, porcelain, remoteBranches: remotes.split('\n').filter(Boolean) satisfies GitStatusSummary['remoteBranches'], recent };
}

export async function readRootWorktreeStatus(cwd: string, runtime: Runtime): Promise<string | null> {
  // The caller has already checked for a .git marker. Status is read-only, but
  // do not expose it until Git confirms this exact directory is the worktree.
  const [root, status] = await Promise.allSettled([
    readRepositoryRoot(cwd, runtime),
    text(new GitHistoryReader(cwd, runtime), worktreeStatusArgs),
  ]);
  if (root.status === 'rejected') throw root.reason;
  if (!root.value || root.value !== await realpath(cwd)) return null;
  if (status.status === 'rejected') throw status.reason;
  return status.value;
}

export async function readRepositoryClean(cwd: string, ignoredPaths: string[], runtime: Runtime): Promise<boolean> {
  const reader = await repositoryReader(cwd, runtime);
  if (!reader) throw failure('ASTRAGIT_GIT_STATE_READ_FAILED', 'Git 工作区已不可用，无法确认是否干净。');
  // Only these internally built exclusion pathspecs enable Git's pathspec syntax.
  const pathspecs = ['.', ...ignoredPaths.map(path => `:(exclude,literal)${path}`)];
  return (await text(reader, ['--no-literal-pathspecs', 'status', '--porcelain=v1', '-z', '-uall', '--ignore-submodules=none', '--', ...pathspecs])).length === 0;
}
