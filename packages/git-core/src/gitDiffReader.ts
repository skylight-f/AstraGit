import { lstat } from 'node:fs/promises';
import { join } from 'node:path';
import { GitHistoryReader } from './gitFileHistory.js';
import { gitIndexCorruptionError, worktreeStatusArgs } from './gitRepositoryState.js';
import { parseGitUnifiedDiff } from './gitUnifiedDiff.js';
import { userFacingErrorCause } from '@astragit/shared';
import type { GitDiffSummary, GitStatusSummary } from './index.js';

type Runtime = { signal?: AbortSignal; env?: NodeJS.ProcessEnv };
export type GitDiffUnavailableReason = 'too_large' | 'too_many_files' | 'read_failed' | 'timeout' | 'encoding' | 'unsupported_files' | 'conflicts';
const maximumBytes = 10 * 1024 * 1024;
const maximumLines = 150_000;
const maximumUntracked = 200;
const concurrentWorkspacePatches = 3;
const failure = (code: string, message: string, cause?: unknown) => Object.assign(new Error(message), { code, operationStage: 'read', ...(cause ? { cause } : {}) });

/** The renderer parses a standard patch; user diff formatting must not change its grammar. */
export const gitDisplayDiffOptions = [
  '--no-ext-diff', '--no-textconv', '--no-color', '--no-relative', '--find-renames',
  '--unified=3', '--inter-hunk-context=0',
  '--output-indicator-new=+', '--output-indicator-old=-', '--output-indicator-context= ',
  '--submodule=short', '--ignore-submodules=none',
];
// -U enables patch output even with --numstat; metadata must not inherit it.
export const gitDisplayDiffMetadataOptions = gitDisplayDiffOptions.filter(option => !option.startsWith('--unified=') && !option.startsWith('--inter-hunk-context='));
// stash show copies/reparses its diff argv. Avoid string-prefix arguments there:
// native Git can emit an unstable line prefix. Configuration preserves standard
// paths without passing borrowed prefix strings through stash's argument parser.
export const gitDisplayDiffConfig = ['-c', 'diff.noprefix=false', '-c', 'diff.mnemonicPrefix=false', '-c', 'diff.srcPrefix=a/', '-c', 'diff.dstPrefix=b/', '-c', 'diff.suppressBlankEmpty=false'];

export function gitDiffReader(cwd: string, runtime: Runtime = {}, indexFile?: string) {
  return new GitHistoryReader(cwd, { ...runtime, env: { ...runtime.env, GIT_DIFF_OPTS: undefined, GIT_EXTERNAL_DIFF: undefined } }, indexFile);
}

export function decodeGitDiffRead(bytes: Buffer): string {
  try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes); }
  catch (cause) { throw failure('ASTRAGIT_GIT_DIFF_ENCODING', '差异或文件名不是有效的 UTF-8，无法完整显示。', cause); }
}

export async function readGitDiffMetadata(reader: GitHistoryReader, args: string[]): Promise<string> {
  try { return decodeGitDiffRead(await reader.run([...gitDisplayDiffConfig, ...args])); }
  catch (cause) {
    const code = (cause as { code?: string }).code;
    if (code === 'ASTRAGIT_CANCELLED' || code === 'ASTRAGIT_GIT_DIFF_ENCODING') throw cause;
    throw failure(code === 'ASTRAGIT_GIT_FILE_HISTORY_TOO_LARGE' ? 'ASTRAGIT_GIT_DIFF_TOO_LARGE' : code === 'ASTRAGIT_GIT_FILE_HISTORY_TIMEOUT' ? 'ASTRAGIT_GIT_DIFF_TIMEOUT' : 'ASTRAGIT_GIT_DIFF_READ_FAILED', '无法完整读取 Git 差异清单，请重新载入并查看 Git 详情。', cause);
  }
}

export function unavailableGitDiff(files: string[], unavailableReason: GitDiffUnavailableReason, error?: unknown): GitDiffSummary {
  return { isRepository: true, files: [...new Set(files)], diffText: '', fileDiffs: [], unavailableReason,
    ...(error ? { readError: userFacingErrorCause(failure('ASTRAGIT_GIT_DIFF_READ_FAILED', '未能完整读取 Git 差异，请查看 Git 详情。', error)) } : {}),
  };
}

function reasonForError(error: unknown): GitDiffUnavailableReason {
  switch ((error as { code?: string }).code) {
    case 'ASTRAGIT_GIT_FILE_HISTORY_TOO_LARGE': case 'ASTRAGIT_GIT_DIFF_TOO_LARGE': return 'too_large';
    case 'ASTRAGIT_GIT_FILE_HISTORY_TIMEOUT': case 'ASTRAGIT_GIT_DIFF_TIMEOUT': return 'timeout';
    case 'ASTRAGIT_GIT_DIFF_ENCODING': return 'encoding';
    default: return 'read_failed';
  }
}

function exceedsLineLimit(text: string): boolean {
  let lines = 1;
  for (let offset = text.indexOf('\n'); offset !== -1; offset = text.indexOf('\n', offset + 1)) {
    if (++lines > maximumLines) return true;
  }
  return false;
}

function parseDisplayDiff(text: string, files: string[], parsedFiles?: GitDiffSummary['fileDiffs']): GitDiffSummary {
  if (Buffer.byteLength(text) > maximumBytes || exceedsLineLimit(text)) return unavailableGitDiff(files, 'too_large');
  // Unmerged/combined patches need the conflict editor, not ordinary hunk actions.
  if (/^(?:diff --(?:cc|combined) |\* Unmerged path )/mu.test(text)) return unavailableGitDiff(files, 'conflicts');
  const fileDiffs = parsedFiles ?? parseGitUnifiedDiff(text);
  const parsed = new Set(fileDiffs.map(file => file.newPath || file.oldPath));
  const expected = new Set(files);
  const missing = files.filter(path => !parsed.has(path));
  const unexpected = [...parsed].filter(path => !expected.has(path));
  if (missing.length || unexpected.length) throw Object.assign(failure('ASTRAGIT_GIT_DIFF_READ_FAILED', 'Git 补丁与变更文件清单不一致，请重新读取。'), { details: `Missing patch paths: ${JSON.stringify(missing.slice(0, 200))}\nUnexpected patch paths: ${JSON.stringify(unexpected.slice(0, 200))}\nReturned diff headers: ${JSON.stringify(text.split('\n').filter(line => line.startsWith('diff ')).slice(0, 200))}` });
  return { isRepository: true, files: [...expected], diffText: text, fileDiffs };
}

/** An aborted metadata read can close before the patch process. Don't report
 * cancellation until every native reader in this group has been reaped. */
export async function awaitGitDiffReads<T extends readonly unknown[] | []>(reader: GitHistoryReader, reads: T) {
  try { return await Promise.all(reads); }
  catch (error) {
    if (reader.runtime.signal?.aborted) await Promise.allSettled(reads);
    throw error;
  }
}

/** No partial stdout is usable, even if it contains a syntactically valid first hunk. */
export async function readGitDisplayDiff(reader: GitHistoryReader, args: string[], paths: string[] | Promise<string[]>, noIndex = false): Promise<GitDiffSummary> {
  // A fixed revision can supply its patch and file list concurrently. Metadata failures
  // must still reject the read, while a failed patch keeps the complete file list.
  const [files, patch] = await awaitGitDiffReads(reader, [
    paths,
    reader.run([...gitDisplayDiffConfig, ...args], undefined, undefined, maximumBytes, noIndex ? [0, 1] : [0])
      .then(bytes => ({ bytes }), (error: unknown) => ({ error })),
  ]);
  try {
    if ('error' in patch) throw patch.error;
    return parseDisplayDiff(decodeGitDiffRead(patch.bytes), files);
  }
  catch (error) {
    if ((error as { code?: string }).code === 'ASTRAGIT_CANCELLED' || reader.runtime.signal?.aborted) throw error;
    return unavailableGitDiff(files, reasonForError(error), error);
  }
}

export function combineGitDisplayDiffs(parts: GitDiffSummary[], files: string[]): GitDiffSummary {
  const unavailable = parts.find(part => part.unavailableReason);
  if (unavailable?.unavailableReason) return { ...unavailable, files: [...new Set(files)] };
  // Each part already passed patch validation. Keep aggregate limits and path checks.
  try { return parseDisplayDiff(parts.map(part => part.diffText).filter(Boolean).join('\n'), files, parts.flatMap(part => part.fileDiffs)); }
  catch (error) { return unavailableGitDiff(files, reasonForError(error), error); }
}

/** Workspace snapshots keep usable status/metadata even when the patch is unavailable. */
export async function readWorkspaceGitDiffs(cwd: string, parseStatus: (text: string) => Pick<GitStatusSummary, 'fileStatuses' | 'clean' | 'conflictFiles'>, runtime: Runtime = {}) {
  const reader = gitDiffReader(cwd, runtime);
  let root: string;
  try { root = (await reader.text(['rev-parse', '--show-toplevel'])).replace(/\r?\n$/u, ''); }
  catch (error) {
    if (runtime.signal?.aborted || (error as { code?: string }).code === 'ASTRAGIT_CANCELLED') throw error;
    if ((error as { exitCode?: number }).exitCode === 128 && /^fatal: (?:not a git repository|this operation must be run in a work tree)/mu.test((error as { stderr?: string }).stderr ?? '')) return null;
    throw failure('ASTRAGIT_GIT_DIFF_READ_FAILED', '无法读取仓库位置，请检查目录权限及 Git 详情。', error);
  }
  return readWorkspaceGitDiffsAtRoot(root, parseStatus, runtime);
}

async function readUntrackedDiff(reader: GitHistoryReader, path: string) {
  try {
    // Embedded repositories are directory status entries, not ordinary untracked files.
    const entry = await lstat(join(reader.cwd, path));
    if (!entry.isFile() && !entry.isSymbolicLink()) return unavailableGitDiff([path], 'unsupported_files');
    return await readGitDisplayDiff(reader, ['diff', ...gitDisplayDiffOptions, '--no-index', '--', '/dev/null', path], [path], true);
  } catch (error) {
    if (reader.runtime.signal?.aborted || (error as { code?: string }).code === 'ASTRAGIT_CANCELLED') throw error;
    return unavailableGitDiff([path], reasonForError(error), error);
  }
}

export async function readWorkspaceGitDiffsAtRoot(root: string, parseStatus: (text: string) => Pick<GitStatusSummary, 'fileStatuses' | 'clean' | 'conflictFiles'>, runtime: Runtime) {
  const reader = gitDiffReader(root, runtime);
  const [porcelain, unstagedNames, stagedNames] = await Promise.allSettled([
    readGitDiffMetadata(reader, worktreeStatusArgs),
    readGitDiffMetadata(reader, ['diff', ...gitDisplayDiffMetadataOptions, '--name-only', '-z', '--', '.']),
    readGitDiffMetadata(reader, ['diff', ...gitDisplayDiffMetadataOptions, '--cached', '--name-only', '-z', '--', '.']),
  ]);
  // Index corruption takes precedence even when a diff metadata command fails first.
  if (porcelain.status === 'rejected') throw gitIndexCorruptionError(porcelain.reason?.cause) ?? porcelain.reason;
  if (unstagedNames.status === 'rejected') throw unstagedNames.reason;
  if (stagedNames.status === 'rejected') throw stagedNames.reason;
  const status = parseStatus(porcelain.value);
  const untracked = status.fileStatuses.filter(file => file.indexStatus === '?').map(file => file.path);
  const unstagedFiles = unstagedNames.value.split('\0').filter(Boolean);
  const stagedFiles = stagedNames.value.split('\0').filter(Boolean);
  const files = [...new Set([...unstagedFiles, ...stagedFiles, ...untracked])];
  const trackedReads = Number(unstagedFiles.length > 0) + Number(stagedFiles.length > 0);
  const readBatch = (start: number, count = concurrentWorkspacePatches) =>
    Promise.all(untracked.slice(start, start + count).map(path => readUntrackedDiff(reader, path)));
  const [unstaged, staged, firstBatch] = await Promise.all([
    unstagedFiles.length ? readGitDisplayDiff(reader, ['diff', ...gitDisplayDiffOptions, '--', '.'], unstagedFiles) : parseDisplayDiff('', []),
    stagedFiles.length ? readGitDisplayDiff(reader, ['diff', ...gitDisplayDiffOptions, '--cached', '--', '.'], stagedFiles) : parseDisplayDiff('', []),
    untracked.length <= maximumUntracked ? readBatch(0, concurrentWorkspacePatches - trackedReads) : [],
  ]);
  const parts: Array<{ stage: NonNullable<GitDiffSummary['fileDiffs'][number]['stage']>; diff: GitDiffSummary }> = [{ stage: 'unstaged', diff: unstaged }, { stage: 'staged', diff: staged }];
  if (untracked.length > maximumUntracked) parts.push({ stage: 'untracked', diff: unavailableGitDiff(untracked, 'too_many_files') });
  else if (!parts.some(part => part.diff.unavailableReason)) {
    let bytes = parts.reduce((sum, part) => sum + Buffer.byteLength(part.diff.diffText), 0);
    // Limit simultaneous Git processes and consume each batch in status order.
    batches: for (let start = 0; start < untracked.length;) {
      runtime.signal?.throwIfAborted();
      const diffs = start === 0 ? firstBatch : await readBatch(start);
      start += diffs.length;
      for (const diff of diffs) {
        parts.push({ stage: 'untracked', diff });
        if (diff.unavailableReason) break batches;
        bytes += Buffer.byteLength(diff.diffText);
        if (bytes > maximumBytes) {
          parts.push({ stage: 'untracked', diff: unavailableGitDiff(untracked, 'too_large') });
          break batches;
        }
      }
    }
  }
  const diff = combineGitDisplayDiffs(parts.map(part => part.diff), files);
  if (!diff.unavailableReason) diff.fileDiffs = parts.flatMap(part => part.diff.fileDiffs.map(file => ({ ...file, stage: part.stage })));
  return { status, diff, stagedDiff: staged, unstagedDiff: unstaged };
}
