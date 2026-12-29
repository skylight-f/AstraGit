export type { GitCodeReviewInput, GitCodeReviewScope, GitCodeReviewReport, GitCodeReviewFinding, GitCodeReviewEvent } from './gitCodeReviewTypes.js';
export { resolveSshWorkspaceLocation } from './sshGitTransport.js';
import { parseGitUnifiedDiff } from './gitUnifiedDiff.js';
import { gitReadExecutable } from './gitReadExecutable.js';
export { gitReadExecutable, prepareGitReads } from './gitReadExecutable.js';
import { readRepositoryContext, readRepositoryStatus, readRepositoryClean, readRepositoryRoot, readRootWorktreeStatus, readSnapshotContext, readRepositoryRevision } from './gitRepositoryState.js';
import { awaitGitDiffReads, gitDiffReader, gitDisplayDiffOptions, gitDisplayDiffMetadataOptions, readGitDiffMetadata, readGitDisplayDiff, readWorkspaceGitDiffs, readWorkspaceGitDiffsAtRoot, type GitDiffUnavailableReason } from './gitDiffReader.js';
import { readGitArchivePreview, writeGitArchive } from './gitArchive.js';
export { parseGitArchiveInput } from './gitArchive.js';
export type { GitArchiveInput, GitArchiveFormat, GitArchivePreview, GitArchiveResult } from './gitArchive.js';
export type { GitDiffUnavailableReason } from './gitDiffReader.js';
export { parseGitUnifiedDiff };
import { readGitLineDiff, prepareGitLineChanges, parseGitLineDiffInput, parseGitLineChange, type GitLineDiffInput, type GitLineChange } from './gitLineOperations.js';
export { parseGitLineDiffInput, parseGitLineChange };
export type { GitLineDiffInput, GitLineDiffPreview, GitLineChange, GitLineSelection } from './gitLineOperations.js';
import { readGitStagePreview, validateGitStageReview, parseGitStagePreviewInput, parseGitLargeFileReview, type GitLargeFileReview, type GitStagePreviewInput } from './gitStageReview.js';
export { parseGitStagePreviewInput, parseGitLargeFileReview };
export type { GitStagePreview, GitStagePreviewInput, GitLargeFileReview } from './gitStageReview.js';
import { readGitLfsState, previewGitLfs, executeGitLfs, parseGitLfsChange, type GitLfsChange } from './gitLfsOperations.js';
import { readGitFlowState, previewGitFlow, executeGitFlow, parseGitFlowChange, type GitFlowChange, type GitFlowOutcome } from './gitFlowOperations.js';
export { parseGitFlowChange };
export type { GitFlowKind, GitFlowConfiguration, GitFlowChange, GitFlowState, GitFlowBranch, GitFlowPreview, GitFlowOutcome, GitFlowRefChange } from './gitFlowOperations.js';
export { parseGitLfsChange };
export type { GitLfsChange, GitLfsState, GitLfsPattern, GitLfsFile, GitLfsPreview } from './gitLfsOperations.js';
import { configureGitExternalTool, readGitExternalToolSettings, previewGitExternalTool, executeGitExternalTool, parseGitExternalToolInput, parseGitExternalToolConfiguration, type GitExternalToolInput, type GitExternalToolConfiguration } from './gitExternalTools.js';
export { parseGitExternalToolInput, parseGitExternalToolConfiguration };
export type { GitExternalToolKind, GitExternalToolInput, GitExternalToolConfiguration, GitExternalToolSettings, GitExternalToolPreview } from './gitExternalTools.js';
import { readGitSubmodules, previewGitSubmodule, executeGitSubmodule, parseGitSubmoduleChange, type GitSubmoduleChange } from './gitSubmoduleOperations.js';
export { parseGitSubmoduleChange };
export type { GitSubmoduleChange, GitSubmoduleState, GitSubmoduleItem, GitSubmodulePreview } from './gitSubmoduleOperations.js';
import { readMailboxPreview, prepareMailboxImport, type GitMailboxInput } from './gitMailboxOperations.js';
export type { GitMailboxInput, GitMailboxPreview, GitMailboxCommit } from './gitMailboxOperations.js';
// Extracted from Zeus for AstraGit on 2026-10-09; package scope and app identity adapted locally.
import { AsyncLocalStorage } from 'node:async_hooks';
import { decodeGitQuotedPath as decodeGitDiagnosticPath } from './gitQuotedPath.js';
import { readTrackedFiles, readFileHistory, readFileRevision, type GitTrackedFileQuery, type GitFileHistoryQuery, type GitFileRevisionQuery } from './gitFileHistory.js';
import { captureHistorySearchScope, searchHistoryScope, type GitHistorySearchScope, type GitHistorySearchQuery } from './gitHistorySearch.js';
import { readPatchPreview, preparePatchImport, exportGitPatch, type GitPatchInput, type GitPatchExportInput } from './gitPatchOperations.js';
import { assertGitTagRef, localGitTags, readGitTagPage, deleteGitRemoteTag, type GitTagQuery } from './gitTagOperations.js';
import { gitCommandConfig } from './gitRemoteEndpoint.js';
export type { GitTagQuery, GitTagPage, GitTagItem, GitTagLocalInfo, GitTagTarget, DeleteRemoteTagInput } from './gitTagOperations.js';
export type { GitPatchSeriesCommit, GitPatchInput, GitPatchPreview, GitPatchExportInput, GitRepositoryPatchExport, GitPatchFile } from './gitPatchOperations.js';
export { validateHistorySearch } from './gitHistorySearch.js';
export type { GitHistorySearchScope, GitHistorySearchQuery, GitHistorySearchPage, GitHistorySearchCommit, GitHistorySearchField } from './gitHistorySearch.js';
export type { GitTrackedFileQuery, GitTrackedFilePage, GitFileHistoryQuery, GitFileHistoryEntry, GitFileHistoryPage, GitFileRevisionQuery, GitFileRevision, GitFileOriginLine } from './gitFileHistory.js';
import { execFile, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { devNull } from 'node:os';
import { realpathSync } from 'node:fs';
import { lstat, mkdir, readdir, readFile, realpath, unlink } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { promisify } from 'node:util';
import { hasUnresolvedGitConflictMarkers, gitRemoteAddressIssue, splitGitRemoteBranch, type RepositorySetupInput, type UserFacingErrorCause } from '@astragit/shared';
import { commitSelectedPaths } from './gitSelectedCommit.js';
import { gitCommitOptionArgs, type GitCommitOptions } from './gitCommitOptions.js';
export { parseGitCommitOptions } from './gitCommitOptions.js';
export type { GitCommitOptions } from './gitCommitOptions.js';
import { executeRepositorySettings, readRepositorySettings, type RepositorySettingsAction } from './gitRepositorySettings.js';
import { readGitWritePreview, type GitResetMode, type GitWritePreview } from './gitDestructivePreview.js';
import { readGitCommitReplayPreview, parseGitCommitReplayInput, gitCommitReplayArguments, gitCommitReplayFailure, type GitCommitReplayInput } from './gitCommitReplay.js';
export { parseGitCommitReplayInput } from './gitCommitReplay.js';
export type { GitCommitReplayInput, GitCommitReplayPreview } from './gitCommitReplay.js';
import { readGitCommitReplaySeriesPreview, gitCommitReplaySeriesArguments, type GitCommitReplaySeriesInput } from './gitCommitReplaySeries.js';
export { parseGitCommitReplaySeriesInput } from './gitCommitReplaySeries.js';
export type { GitCommitReplaySeriesInput, GitCommitReplaySeriesPreview } from './gitCommitReplaySeries.js';
import { resolveGitFileLocation, type GitFileIntent } from './gitFileLocation.js';
import { appendGitIgnore, readGitIgnorePreview, type GitIgnoreInput, type GitIgnoreScope } from './gitIgnore.js';
import { readGitHiddenChanges, readInteractiveRebasePreview, executeInteractiveRebase, prepareInteractiveRebaseControl, readRebaseEditState, type GitInteractiveRebaseInput, type GitRebaseEditState } from './gitInteractiveRebase.js';
export type { GitInteractiveRebaseInput, GitInteractiveRebasePreview, GitRebasePlanStep, GitRebasePlanAction, GitRebaseEditState } from './gitInteractiveRebase.js';
import { readStopTracking, gitFileSelection } from './gitFileTracking.js';
import { readIgnoredFiles, requireIgnoredSelection, gitIgnoreMatches, type GitIgnoredQuery } from './gitIgnoredFiles.js';
export type { GitIgnoreMatch, GitIgnoredItem, GitIgnoredPage, GitIgnoredQuery } from './gitIgnoredFiles.js';
export type { GitStopTrackingPreview } from './gitFileTracking.js';
export type { GitIgnoreInput, GitIgnorePreview, GitIgnoreScope } from './gitIgnore.js';
export type { GitFileIntent, GitFileLocation } from './gitFileLocation.js';
export type { GitResetMode, GitWritePreview } from './gitDestructivePreview.js';
export type { ProjectGitRepositorySettings, RepositorySettingsAction } from './gitRepositorySettings.js';
import { discardProjectConflicts, readConflictWorktreeRevision, readProjectConflict, saveProjectConflict, type ProjectGitConflictFile, type ProjectGitConflictWriteResult, type SaveProjectGitConflictInput } from './gitProjectConflict.js';
export type { ProjectGitConflictFile, ProjectGitConflictIndexStage, ProjectGitConflictWriteResult, SaveProjectGitConflictInput } from './gitProjectConflict.js';
export { readSelectedCommitFingerprint, readSelectedGitCommitChanges, type GitCommitSelectionMode } from './gitCommitSelectionContext.js';

const execFileAsync = promisify(execFile);
/** 当前工作台操作的取消、凭据环境和命令记录回调，彼此隔离。 */
const projectGitExecution = new AsyncLocalStorage<{ signal?: AbortSignal; env?: NodeJS.ProcessEnv; onCommand?: (command: string) => Promise<void>; onOutput?: (text: string) => void; timeoutMs?: number; gracefulStop?: boolean }>();
const gitDirectoryEnvironment = { GIT_DIR: undefined, GIT_COMMON_DIR: undefined, GIT_WORK_TREE: undefined, GIT_INDEX_FILE: undefined, GIT_NAMESPACE: undefined, GIT_OBJECT_DIRECTORY: undefined, GIT_ALTERNATE_OBJECT_DIRECTORIES: undefined, GIT_PREFIX: undefined };

export interface GitStatusSummary {
  isRepository: boolean;
  branch: string;
  clean: boolean;
  changedFiles: string[];
  conflictFiles: string[];
  fileStatuses: GitFileStatus[];
  remoteBranches: string[];
  recentCommits: GitRecentCommit[];
}

export interface GitWorktreeEntry {
  path: string;
  headSha: string;
  branch: string | null;
  bare: boolean;
  detached: boolean;
  locked: boolean;
  prunable: boolean;
}

export interface GitRepositoryContext {
  isRepository: boolean;
  topLevel: string;
  branch: string;
  detached: boolean;
  headSha: string;
  localBranches: string[];
  remoteBranches: string[];
  remotes: string[];
  worktrees: GitWorktreeEntry[];
}

export interface DiscoveredGitRepository {
  name: string;
  relativePath: string;
  localPath: string;
  branch: string;
  headSha: string;
  clean: boolean;
  localBranches: string[];
  remotes: string[];
  context: GitRepositoryContext;
}

export type GitFileStatusCategory = 'added' | 'modified' | 'deleted' | 'renamed' | 'untracked' | 'conflict' | 'other';

export interface GitFileStatus {
  path: string;
  originalPath?: string;
  indexStatus: string;
  workingTreeStatus: string;
  category: GitFileStatusCategory;
}

export interface GitRecentCommit {
  hash: string;
  shortHash: string;
  subject: string;
  author: string;
  authoredAt: string;
  parentHashes: string[];
}

export interface ProjectGitStashEntry {
  ref: string;
  hash: string;
  subject: string;
  author: string;
  authoredAt: string;
}

export interface ProjectGitRecentRef {
  ref: string;
  kind: 'local' | 'remote' | 'tag' | 'revision';
}

export interface ProjectGitRepositorySnapshot {
  rebaseEdit?: GitRebaseEditState | null;
  /** Identifies the index shown for an explicit amend confirmation. */
  indexFingerprint?: string;
  submodules?: { path: string; initialized: boolean; recordedSha?: string }[];
  integrationState?: 'merge' | 'rebase' | 'cherry_pick' | 'revert' | 'am' | null;
  /** Native sequencer is applying changes without automatic commits. */
  integrationNoCommit?: boolean;
  branch: string;
  detached: boolean;
  headTags: string[];
  headSha: string;
  upstream: string | null;
  ahead: number;
  behind: number;
  clean: boolean;
  fileStatuses: GitFileStatus[];
  conflictFiles: string[];
  localBranches: string[];
  checkedOutBranches: string[];
  /** 仅用于展示的脱敏远端地址与各本地分支的跟踪关系。 */
  remoteDetails?: Array<{ name: string; fetchUrl: string; pushUrl: string; pushUrls?: string[]; pushFingerprint?: string }>;
  localBranchHeads?: Record<string, string>;
  remoteBranchHeads?: Record<string, string>;
  remoteDefaultBranches?: string[];
  branchUpstreamRefs?: Record<string, string>;
  branchRemoteUpstreams?: Record<string, { remote: string; branch: string }>;
  branchUpstreams?: Record<string, string>;
  /** 每个已设置上游的本地分支，相对其远端跟踪分支的提交差异。 */
  branchDivergences?: Record<string, { ahead: number; behind: number }>;
  remoteBranches: string[];
  remotes: string[];
  tags: string[];
  recentRefs: ProjectGitRecentRef[];
  recentCommits: GitRecentCommit[];
  outgoingCommits: GitRecentCommit[];
  stashes: ProjectGitStashEntry[];
  diff: GitDiffSummary;
  stagedDiff: GitDiffSummary;
  unstagedDiff: GitDiffSummary;
}

export type ProjectGitAction =
  | { type: 'cherry_pick_series'; input: GitCommitReplaySeriesInput; expectedFingerprint: string }
  | ({ type: 'interactive_rebase' } & GitInteractiveRebaseInput)
  | { type: 'amend_rebase_step'; message: string; expectedHeadSha: string; expectedIndexFingerprint: string; expectedStepFingerprint: string }
  | { type: 'stage_ignored'; paths: string[]; largeFileReview?: GitLargeFileReview }
  | { type: 'stop_tracking'; paths: string[]; force?: boolean; expectedFingerprint: string }
  | ({ type: 'ignore'; expectedFingerprint: string } & GitIgnoreInput)
  | { type: 'reset_revision'; targetSha: string; mode: GitResetMode; expectedFingerprint: string; discardNestedRepositories?: boolean }
  | { type: 'skip_integration'; kind: 'rebase' | 'cherry_pick' | 'revert' | 'am'; expectedFingerprint: string; discardNestedRepositories?: boolean }
  | RepositorySettingsAction
  | { type: 'amend_commit'; message: string; options?: GitCommitOptions; expectedHeadSha: string; expectedBranch: string; expectedIndexFingerprint: string }
  | { type: 'discard'; paths: string[]; useCurrentConflictVersion?: boolean }
  | { type: 'delete_untracked'; paths: string[] }
  | { type: 'rename_branch'; branchName: string; newName: string }
  | { type: 'create_tag'; tagName: string; revision: string; message?: string; annotated?: boolean; expectedTargetSha?: string }
  | { type: 'push_tag'; tagName: string; remote: string; expectedTagObjectSha?: string; expectedRemotePushFingerprint?: string }
  | { type: 'delete_tag'; tagName: string; expectedTagObjectSha?: string }
  | { type: 'delete_remote_tag'; tagName: string; remote: string; expectedRemotePushFingerprint: string; expectedTargets: Array<string | null> }
  | { type: 'subtree'; operation: 'add' | 'pull' | 'push'; path: string; remote: string; branch: string }
  | { type: 'external_tool'; input: GitExternalToolInput; expectedFingerprint: string }
  | { type: 'manage_lfs'; change: GitLfsChange; expectedFingerprint: string }
  | { type: 'manage_flow'; change: GitFlowChange; expectedFingerprint: string }
  | { type: 'configure_external_tool'; configuration: GitExternalToolConfiguration; expectedFingerprint: string }
  | { type: 'manage_submodule'; change: GitSubmoduleChange; expectedFingerprint: string }
  | { type: 'submodule_update'; path: string }
  | { type: 'fetch'; remote?: string }
  | { type: 'stage'; paths: string[]; largeFileReview?: GitLargeFileReview }
  | { type: 'unstage'; paths: string[] }
  | { type: 'import_mailbox'; mailbox: GitMailboxInput; expectedFingerprint: string }
  | { type: 'import_patch'; patch: GitPatchInput; expectedFingerprint: string }
  | { type: 'apply_line_changes'; input: GitLineChange; largeFileReview?: GitLargeFileReview }
  | { type: 'apply_patch'; patch: string; reverse?: boolean; target?: 'index' | 'worktree' }
  | { type: 'commit'; message: string; options?: GitCommitOptions; paths?: string[]; selectionMode?: 'worktree' | 'staged'; expectedFingerprint?: string; expectedHeadSha?: string; expectedBranch?: string; requireMerge?: boolean }
  | { type: 'push'; remote?: string; sourceBranch?: string; targetBranch?: string; setUpstream?: boolean; forceWithLease?: boolean; pushTags?: boolean; pushAllTags?: boolean; expectedHeadSha?: string; expectedBranch?: string }
  | { type: 'pull'; remote?: string; targetBranch?: string; strategy: 'rebase' | 'merge'; commitMerge?: boolean; includeMergeLog?: boolean; noFastForward?: boolean }
  | { type: 'update'; strategy: 'merge' | 'rebase' | 'reset'; smart?: boolean }
  | { type: 'checkout'; branchName: string; smart?: boolean; stashBeforeCheckout?: boolean; expectedSwitchFingerprint?: string }
  | { type: 'checkout_revision'; revision: string; smart?: boolean; stashBeforeCheckout?: boolean; expectedSwitchFingerprint?: string }
  | { type: 'create_branch'; branchName: string; baseRef?: string; trackRemote?: boolean; smart?: boolean; stashBeforeCheckout?: boolean; expectedSwitchFingerprint?: string }
  | { type: 'delete_branch'; branchName: string; force?: boolean; expectedTargetHeadSha?: string }
  | { type: 'delete_remote_branch'; remote: string; branchName: string; expectedTargetHeadSha: string; expectedRemotePushFingerprint: string }
  | { type: 'set_upstream'; branchName: string; upstreamRef: string | null; expectedUpstreamRef: string | null; expectedTargetHeadSha: string }
  | { type: 'revert'; revision: string; mainline?: number; commit?: boolean; includeSourceId?: boolean; expectedFingerprint?: string }
  | { type: 'cherry_pick'; revision: string; mainline?: number; commit?: boolean; includeSourceId?: boolean; expectedFingerprint?: string }
  | { type: 'merge'; branchName: string; commitMerge?: boolean; includeMergeLog?: boolean; noFastForward?: boolean; expectedHeadSha?: string; expectedBranch?: string; expectedSourceHeadSha?: string }
  | { type: 'rebase'; branchName: string }
  | { type: 'stash'; message?: string; includeUntracked?: boolean; keepIndex?: boolean }
  | { type: 'apply_stash'; stashRef: string; expectedStashHash?: string; pop?: boolean; expectedSwitchFingerprint?: string }
  | { type: 'drop_stash'; stashRef: string; expectedStashHash?: string }
  | { type: 'continue_integration' | 'abort_integration'; kind: 'merge' | 'rebase' | 'cherry_pick' | 'revert' | 'am' };

export interface ProjectGitActionResult extends GitRunnerResult {
  action: ProjectGitAction['type'];
  outcome: 'completed' | 'conflict';
  branch: string;
  headSha: string;
  conflictFiles: string[];
  flow?: GitFlowOutcome;
}

/** 桌面控制台只接收操作展示信息，不携带完整仓库快照。 */
export interface ProjectGitOperationRecord {
  /** 耐久命令身份，用于合并刷新结果和去重。 */
  id: string;
  /** 当前项目内的稳定仓库身份。 */
  repositoryId: string;
  /** 仓库名称来自当前项目发现结果。 */
  repositoryName: string;
  /** 历史记录未保存动作时保持未知，不从输出猜测。 */
  action: string | null;
  /** 开始接纳操作的真实时间，亦为历史排序时间。 */
  startedAt: string;
  /** 终态耗时；仍在执行时不展示虚假的固定耗时。 */
  durationMs: number | null;
  /** 忠实区分确定结果、写前失败与写出后未知。 */
  status: 'running' | 'completed' | 'conflict' | 'failed_before_write' | 'unknown_after_write' | 'recorded';
  /** 原有脱敏输出或账本保留的错误摘要。 */
  output: string;
  /** 实际调用的 Git 命令；旧账本未保存时保持空值。 */
  commands: string[] | null;
  /** 明示历史信息缺失和本页输出的展示上限。 */
  limitations: Array<'action_unavailable' | 'output_not_saved' | 'output_truncated' | 'commands_not_saved' | 'commands_truncated'>;
}

/** 控制台历史页固定 50 条，计数始终代表整个项目的历史总量。 */
export interface ProjectGitOperationPage {
  /** 本页按时间和命令身份倒序排列。 */
  items: ProjectGitOperationRecord[];
  /** 当前查询范围内的真实记录总数。 */
  total: number;
  /** 服务端生成的不透明分页位置，空值表示已到末尾。 */
  nextCursor: string | null;
}

export interface ProjectGitCommitDetail {
  commit: GitRecentCommit;
  body: string;
  /** Exact Git message, including intentional leading/trailing whitespace. */
  fullMessage?: string;
  parentHashes: string[];
  files: Array<{ path: string; originalPath?: string; additions: number; deletions: number }>;
  diff: GitDiffSummary;
}

export interface GitRevisionComparison {
  /** Immutable before/after commits, in the direction selected by the user. */
  revisions: [string, string];
  files: ProjectGitCommitDetail['files'];
  diff: GitDiffSummary;
}

export interface GitDiffSummary {
  isRepository: boolean;
  files: string[];
  diffText: string;
  fileDiffs: GitFileDiff[];
  /** The file list is intact, but no complete patch was returned. Never export it as an empty patch. */
  unavailableReason?: GitDiffUnavailableReason;
  /** Merge commit previews explicitly identify the comparison parent. */
  comparisonParent?: string;
  readError?: UserFacingErrorCause;
}

export type GitDiffFileChangeType = 'added' | 'deleted' | 'modified' | 'renamed' | 'copied';
export type GitDiffLineType = 'context' | 'addition' | 'deletion' | 'metadata';

export interface GitDiffLine {
  type: GitDiffLineType;
  content: string;
  oldLineNumber: number | null;
  newLineNumber: number | null;
}

export interface GitDiffHunk {
  header: string;
  oldStart: number;
  oldLines: number;
  newStart: number;
  newLines: number;
  lines: GitDiffLine[];
}

export interface GitFileDiff {
  /** Aggregate workspace reads preserve each index/worktree version separately. */
  stage?: 'staged' | 'unstaged' | 'untracked';
  oldPath: string;
  newPath: string;
  changeType: GitDiffFileChangeType;
  /** Gitlink 子模块的差异应展示提交指针行，不应作为普通目录预览。 */
  isSubmodule?: boolean;
  isBinary?: boolean;
  addedLines: number;
  deletedLines: number;
  hunks: GitDiffHunk[];
}

export interface GitPatchExport {
  fileName: string;
  mimeType: 'text/x-patch';
  patchText: string;
  files: string[];
  createdAt: string;
}

/** 读取仓库、分支和 worktree 身份；该快照不修改 refs 或工作区。 */
export async function getGitRepositoryContext(cwd: string, signal?: AbortSignal): Promise<GitRepositoryContext> {
  return readRepositoryContext(cwd, fileHistoryRuntime(signal));
}

/**
 * 在项目容器内完整发现真实 Git 根目录；只返回候选，不替用户登记仓库。
 * 扫描跳过依赖、构建产物和 AstraGit 自己的 worktree 根，避免把缓存仓库误纳入项目。
 * 目录或仓库不可读时抛出错误，禁止把不完整扫描伪装成空清单；退出可中止遍历。
 */
export async function discoverGitRepositories(containerPath: string, maxDepth = 6, signal?: AbortSignal, include?: (location: GitRepositoryLocation) => boolean): Promise<DiscoveredGitRepository[]> {
  const execution = projectGitExecution.getStore();
  const combined = signal && execution?.signal ? AbortSignal.any([signal, execution.signal]) : signal ?? execution?.signal;
  return projectGitExecution.run({ ...execution, signal: combined, env: { ...execution?.env, GIT_OPTIONAL_LOCKS: '0' } }, async () => {
    const locations = await discoverGitRepositoryLocations(containerPath, maxDepth, combined);
    // 定向操作只读取目标仓库的 Git 状态，同时保留项目范围和仓库根校验。
    return readDiscoveredRepositories(include ? locations.filter(include) : locations, combined);
  });
}

export async function hasGitRepositoryMarker(directoryPath: string): Promise<boolean> {
  const marker = await lstat(join(directoryPath, '.git')).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  return Boolean(marker?.isDirectory() || marker?.isFile());
}

async function findRepositoryCandidates(containerRoot: string, maxDepth: number, signal?: AbortSignal, options?: { skipHidden: boolean; stopAtRepository: boolean; onUnreadable(): void }): Promise<string[]> {
  if (dirname(containerRoot) === containerRoot) throw new Error('请选择实际项目目录，不能在文件系统根目录发现仓库。');
  const candidates = new Set<string>();
  const skippedDirectories = new Set(['.git', '.tmp', '.astragit-worktrees', 'node_modules', 'dist', 'build', 'target', '.next', '.turbo', '.cache']);

  let currentLevel = [containerRoot];
  for (let depth = 0; depth <= maxDepth && currentLevel.length > 0; depth += 1) {
    const nested = await mapWithConcurrency(currentLevel, 8, async (directoryPath) => {
      signal?.throwIfAborted();
      try {
        if (await hasGitRepositoryMarker(directoryPath)) {
          candidates.add(canonicalFilesystemPath(directoryPath));
          if (options?.stopAtRepository) return [];
        }
        if (depth === maxDepth) return [];
        const entries = await readdir(directoryPath, { withFileTypes: true });
        return entries
          .filter(entry => entry.isDirectory() && !entry.isSymbolicLink() && !skippedDirectories.has(entry.name) && !(options?.skipHidden && entry.name.startsWith('.')))
          .map(entry => join(directoryPath, entry.name));
      } catch (error) {
        if (options && directoryPath !== containerRoot) {
          options.onUnreadable();
          return [];
        }
        /** 权限错误码放在消息开头，跨进程丢失错误属性后仍能显示明确原因。 */
        const permissionCode = error instanceof Error && 'code' in error && (error.code === 'EACCES' || error.code === 'EPERM') ? `${error.code}: ` : '';
        throw new Error(`${permissionCode}无法完整读取项目目录 ${directoryPath}：${error instanceof Error ? error.message : String(error)}`, { cause: error });
      }
    });
    currentLevel = nested.flat();
  }
  return [...candidates];
}

export async function scanGitProjectDirectories(directory: string, signal?: AbortSignal) {
  const root = await realpath(directory);
  let skipped = 0;
  const candidates = await findRepositoryCandidates(root, 1, signal, { skipHidden: true, stopAtRepository: true, onUnreadable: () => { skipped += 1; } });
  const directories = await mapWithConcurrency(candidates, 4, async (candidate) => {
    try {
      if (isPathInside(root, candidate) && await readRepositoryRoot(candidate, { signal }) === candidate) return candidate;
    } catch (error) {
      signal?.throwIfAborted();
      if ((error as { code?: string }).code === 'ASTRAGIT_GIT_EXECUTABLE_MISSING') throw error;
    }
    skipped += 1;
    return null;
  });
  return { directories: directories.filter(path => path !== null).sort((left, right) => left.localeCompare(right)), skipped };
}

export async function verifyGitProjectDirectories(root: string, directories: string[], signal?: AbortSignal): Promise<void> {
  await mapWithConcurrency(directories, 4, async (directory) => {
    if (!isPathInside(root, directory) || await realpath(directory).catch(() => null) !== directory || await readRepositoryRoot(directory, { signal }) !== directory) {
      throw gitCoreError('ASTRAGIT_GIT_REPOSITORY_REQUIRED', `目录已移动或不再是有效的 Git 仓库：${directory}`);
    }
  });
}

export type GitRepositoryLocation = Pick<DiscoveredGitRepository, 'name' | 'relativePath' | 'localPath'>;

/** 候选目录只做文件系统扫描，由各调用方在读取时验证 Git 仓库根目录。 */
export async function discoverGitRepositoryLocations(containerPath: string, maxDepth = 6, signal?: AbortSignal): Promise<GitRepositoryLocation[]> {
  const containerRoot = canonicalFilesystemPath(containerPath);
  const candidates = await findRepositoryCandidates(containerRoot, maxDepth, signal);
  return candidates.flatMap((localPath) => {
    const repositoryRelativePath = relative(containerRoot, localPath);
    if (repositoryRelativePath === '..' || repositoryRelativePath.startsWith(`..${sep}`) || isAbsolute(repositoryRelativePath)) return [];
    return [{
      name: basename(localPath),
      relativePath: repositoryRelativePath ? repositoryRelativePath.split(sep).join('/') : '.',
      localPath,
    }];
  }).sort((left, right) => left.relativePath.localeCompare(right.relativePath));
}

async function readDiscoveredRepositories(locations: GitRepositoryLocation[], signal?: AbortSignal): Promise<DiscoveredGitRepository[]> {
  return mapWithConcurrency(locations, 4, async (location) => {
    signal?.throwIfAborted();
    const [context, clean] = await Promise.all([getGitRepositoryContext(location.localPath), getGitWorktreeClean(location.localPath)]);
    if (!context.isRepository || canonicalFilesystemPath(context.topLevel) !== location.localPath) throw new Error(`无法读取 Git 仓库 ${location.localPath}，请检查目录权限和仓库状态。`);
    return {
      ...location,
      branch: context.branch,
      headSha: context.headSha,
      clean,
      localBranches: context.localBranches,
      remotes: context.remotes,
      context,
    } satisfies DiscoveredGitRepository;
  });
}

async function mapWithConcurrency<Input, Output>(items: Input[], concurrency: number, operation: (item: Input, index: number) => Promise<Output>): Promise<Output[]> {
  const results = new Array<Output>(items.length);
  let nextIndex = 0;
  const worker = async (): Promise<void> => {
    while (true) {
      const index = nextIndex;
      nextIndex += 1;
      if (index >= items.length) return;
      results[index] = await operation(items[index]!, index);
    }
  };
  await Promise.all(Array.from({ length: Math.min(Math.max(1, concurrency), items.length) }, () => worker()));
  return results;
}

/** 只读取工作区是否干净，避免为能力列表生成完整差异。 */
export async function getGitWorktreeClean(cwd: string, ignoredPaths: string[] = []): Promise<boolean> {
  const ignored = ignoredPaths.map((path) => requireSafeWorkspacePath(path));
  return readRepositoryClean(cwd, ignored, fileHistoryRuntime());
}

function parseGitNumStat(stdout: string, strict = false): Array<{ path: string; originalPath?: string; additions: number; deletions: number }> {
  const invalid = () => gitCoreError('ASTRAGIT_GIT_DIFF_READ_FAILED', 'Git 返回的变更文件统计不完整，请重新载入。');
  if (strict && stdout && !stdout.endsWith('\0')) throw invalid();
  const records = stdout.split('\0');
  const entries: Array<{ path: string; originalPath?: string; additions: number; deletions: number }> = [];
  for (let index = 0; index < records.length; index += 1) {
    const record = records[index] ?? '';
    if (!record) continue;
    const firstTab = record.indexOf('\t');
    const secondTab = firstTab >= 0 ? record.indexOf('\t', firstTab + 1) : -1;
    if (firstTab < 0 || secondTab < 0) { if (strict) throw invalid(); continue; }
    if (strict && (!/^(?:[0-9]+|-)$/u.test(record.slice(0, firstTab)) || !/^(?:[0-9]+|-)$/u.test(record.slice(firstTab + 1, secondTab)))) throw invalid();
    const additions = Number.parseInt(record.slice(0, firstTab), 10);
    const deletions = Number.parseInt(record.slice(firstTab + 1, secondTab), 10);
    const inlinePath = record.slice(secondTab + 1);
    if (inlinePath) {
      entries.push({ path: inlinePath, additions: Number.isFinite(additions) ? additions : 0, deletions: Number.isFinite(deletions) ? deletions : 0 });
      continue;
    }
    const originalPath = records[++index] ?? '';
    const path = records[++index] ?? originalPath;
    if (strict && (!originalPath || !path)) throw invalid();
    if (path) entries.push({ path, ...(originalPath && originalPath !== path ? { originalPath } : {}), additions: Number.isFinite(additions) ? additions : 0, deletions: Number.isFinite(deletions) ? deletions : 0 });
  }
  return entries;
}

/** Refresh only the configured remote-tracking refs, without prompting or fetching nested repositories. */
export async function autoFetchProjectGitRepository(cwd: string, signal: AbortSignal, credentialsEnv?: NodeJS.ProcessEnv): Promise<boolean> {
  const env = { ...credentialsEnv, GIT_ASKPASS: 'false', SSH_ASKPASS: 'false', SSH_ASKPASS_REQUIRE: 'never', GCM_INTERACTIVE: 'never', GCM_GUI_PROMPT: '0' };
  return projectGitExecution.run({ signal, env, timeoutMs: 30_000, gracefulStop: true }, async () => {
    const context = await getGitRepositoryContext(cwd, signal);
    if (!context.isRepository || !context.remotes.length) return false;
    const upstream = context.detached ? '' : await requireGitStdout(cwd, ['config', '--default', '', '--get', `branch.${context.branch}.remote`]);
    const remote = requireKnownRemote(context, upstream === '.' ? undefined : upstream);
    const configured = await runGit(cwd, ['config', '--null', '--get-all', `remote.${remote}.fetch`]);
    const refspecs = configured.stdout.split('\0').filter(Boolean);
    // Respect single-branch clones and exclusions. Mirror mappings can write local branches.
    const tracking = refspecs.filter(spec => spec.split(':')[1]?.startsWith(`refs/remotes/${remote}/`));
    if (!tracking.length) return false;
    await runGit(cwd, ['-c', `core.hooksPath=${devNull}`, '-c', 'credential.interactive=false',
      'fetch', '--atomic', '--prune', '--no-prune-tags', '--no-tags', '--no-write-fetch-head',
      '--no-recurse-submodules', '--no-auto-maintenance', '--refmap=', '--', remote,
      ...tracking, ...refspecs.filter(spec => spec.startsWith('^'))]);
    return true;
  });
}

export type HighRiskGitOperation = 'commit' | 'stash' | 'apply_stash' | 'rollback' | 'branch' | 'switch_branch' | 'pull' | 'push';
export type GitOperationConfirmationStatus = 'pending' | 'confirmed' | 'rejected';

export interface CreateGitOperationConfirmationInput {
  operation: HighRiskGitOperation;
  cwd: string;
  reason: string;
  message?: string;
}

export interface GitOperationConfirmation extends CreateGitOperationConfirmationInput {
  id: string;
  status: GitOperationConfirmationStatus;
  riskLevel: 'high';
  confirmationText: string;
  createdAt: string;
  expiresAt: string;
  confirmedAt?: string;
  rejectedAt?: string;
  rejectedReason?: string;
}

export interface CreateGitOperationConfirmationOptions {
  createdAt?: Date;
  ttlMs?: number;
}

export interface GitRunnerResult {
  stdout: string;
  stderr: string;
  /** 冲突发生在 Git 集成过程，或集成后恢复本地修改的过程。 */
  operationStage?: 'integration' | 'restore';
  /** 只有已确认保留的临时贮藏才填入此字段。 */
  savedStash?: string;
}

export type GitCommandRunner = (cwd: string, args: string[]) => Promise<GitRunnerResult>;

export interface ExecuteHighRiskGitOperationInput {
  confirmation: GitOperationConfirmation;
  operation: HighRiskGitOperation;
  message?: string;
  branchName?: string;
  baseRef?: string;
  stashRef?: string;
  remote?: string;
  targetRef?: string;
  runner?: GitCommandRunner;
}

export interface ExecutedGitOperationResult extends GitRunnerResult {
  operation: HighRiskGitOperation;
  cwd: string;
  args: string[];
}

/**
 * 为 Git 写操作创建二次确认记录；该函数只生成确认意图，不执行任何 Git 命令。
 */
export function createGitOperationConfirmation(input: CreateGitOperationConfirmationInput, options: CreateGitOperationConfirmationOptions = {}): GitOperationConfirmation {
  const createdAtDate = options.createdAt ?? new Date();
  const ttlMs = options.ttlMs ?? 10 * 60 * 1000;
  const createdAt = createdAtDate.toISOString();
  const expiresAt = new Date(createdAtDate.getTime() + ttlMs).toISOString();
  return {
    ...input,
    id: `git-confirm-${createdAt}-${input.operation}`.replace(/[^a-zA-Z0-9_-]/g, '-'),
    status: 'pending',
    riskLevel: 'high',
    confirmationText: gitConfirmationText(input.operation),
    createdAt,
    expiresAt,
  };
}

/** 将等待确认的 Git 操作标记为已确认，调用方拿到确认后才能执行真实 Git 写命令。 */
export function confirmGitOperation(confirmation: GitOperationConfirmation, confirmedAt = new Date()): GitOperationConfirmation {
  return {
    ...confirmation,
    status: 'confirmed',
    confirmedAt: confirmedAt.toISOString(),
  };
}

/** 将等待确认的 Git 操作标记为已拒绝；拒绝只记录用户意图，不执行任何 Git 写命令。 */
export function rejectGitOperation(confirmation: GitOperationConfirmation, rejectedAt = new Date(), rejectedReason?: string): GitOperationConfirmation {
  return {
    ...confirmation,
    status: 'rejected',
    rejectedAt: rejectedAt.toISOString(),
    rejectedReason,
  };
}

/** 判断 Git 高风险确认是否已过期；过期确认不能再用于执行写操作。 */
export function isGitConfirmationExpired(confirmation: GitOperationConfirmation, now = new Date()): boolean {
  return now.getTime() >= new Date(confirmation.expiresAt).getTime();
}

function gitConfirmationText(operation: HighRiskGitOperation): string {
  const labels: Record<HighRiskGitOperation, string> = {
    commit: 'Git commit',
    stash: 'Git stash',
    apply_stash: 'Git stash apply',
    rollback: 'Git rollback',
    branch: 'Git branch',
    switch_branch: 'Git switch',
    pull: 'Git pull',
    push: 'Git push',
  };
  return `确认执行 ${labels[operation]}`;
}

/** 在确认完成后执行受控 Git 写操作；参数由白名单构造，调用方不能传入任意 git 子命令。 */
export async function executeHighRiskGitOperation(input: ExecuteHighRiskGitOperationInput): Promise<ExecutedGitOperationResult> {
  if (input.confirmation.status !== 'confirmed') {
    throw new Error('Git operation requires a confirmed confirmation');
  }
  if (input.confirmation.operation !== input.operation) {
    throw new Error('Git operation must match the confirmed operation');
  }
  const args = buildHighRiskGitOperationArgs(input);
  const runner = input.runner ?? defaultGitCommandRunner;
  const output = await runner(input.confirmation.cwd, args);
  return {
    operation: input.operation,
    cwd: input.confirmation.cwd,
    args,
    stdout: output.stdout,
    stderr: output.stderr,
  };
}

function buildHighRiskGitOperationArgs(input: ExecuteHighRiskGitOperationInput): string[] {
  switch (input.operation) {
    case 'commit':
      return ['commit', '-m', requireSafeGitText(input.message ?? input.confirmation.message, 'commit message')];
    case 'stash':
      return ['stash', 'push', '-m', requireSafeGitText(input.message ?? input.confirmation.message ?? input.confirmation.reason, 'stash message')];
    case 'apply_stash':
      return ['stash', 'apply', requireSafeGitRef(input.stashRef ?? 'stash@{0}', 'stash ref')];
    case 'rollback':
      return ['restore', '--source', requireSafeGitRef(input.targetRef ?? 'HEAD', 'rollback ref'), '--', '.'];
    case 'branch':
      return ['switch', '-c', requireSafeGitRef(input.branchName, 'branch name'), ...(input.baseRef ? [requireSafeGitRef(input.baseRef, 'base ref')] : [])];
    case 'switch_branch':
      return ['switch', requireSafeGitRef(input.branchName, 'branch name')];
    case 'pull':
      return ['pull', '--ff-only', requireSafeGitRef(input.remote ?? 'origin', 'remote'), requireSafeGitRef(input.targetRef ?? 'HEAD', 'pull ref')];
    case 'push':
      return ['push', requireSafeGitRef(input.remote ?? 'origin', 'remote'), requireSafeGitRef(input.targetRef ?? 'HEAD', 'push ref')];
  }
}

function requireSafeGitText(value: string | undefined, label: string): string {
  const normalized = value?.trim() ?? '';
  if (!normalized) throw new Error(`Git ${label} is required`);
  if (normalized.includes('\0')) throw new Error(`Git ${label} contains unsafe characters`);
  return normalized;
}

function requireSafeGitRef(value: string | undefined, label: string): string {
  const normalized = value?.trim() ?? '';
  if (!normalized) throw new Error(`Git ${label} is required`);
  if (!/^[A-Za-z0-9._/@{}:+~-]+$/u.test(normalized) || normalized.includes('..') || normalized.startsWith('-')) {
    throw new Error(`Git ${label} contains unsafe characters`);
  }
  return normalized;
}

function requireGitObjectId(value: string | undefined, label: string): string {
  const normalized = value?.trim() ?? '';
  if (!/^[0-9a-f]{40,64}$/u.test(normalized)) throw gitCoreError('ASTRAGIT_GIT_OBJECT_ID_INVALID', `Git ${label} must be an exact object ID.`);
  return normalized;
}

/** 分支名称只服从 Git 自身规则，避免手写字符白名单拒绝中文或 # 等合法字符。 */
async function assertGitBranchFormat(cwd: string, branchName: string | undefined, label: string): Promise<string> {
  const normalized = branchName?.trim() ?? '';
  if (!normalized) throw gitCoreError('ASTRAGIT_GIT_BRANCH_REQUIRED', `Git ${label} is required.`);
  try {
    await execFileAsync('git', ['check-ref-format', '--branch', normalized], { cwd });
  } catch {
    throw gitCoreError('ASTRAGIT_GIT_BRANCH_INVALID', `Invalid Git ${label}: ${normalized}`);
  }
  return normalized;
}

function localBranchRef(branchName: string): string {
  return `refs/heads/${branchName}`;
}

async function defaultGitCommandRunner(cwd: string, args: string[], input?: string | Uint8Array): Promise<GitRunnerResult> {
  const execution = projectGitExecution.getStore();
  execution?.signal?.throwIfAborted();
  // 由实际参数生成命令；先耐久记录调用，再启动 Git，失败和中断也能追溯。
  await execution?.onCommand?.(formatGitCommand(args, input !== undefined));
  execution?.signal?.throwIfAborted();
  return new Promise((resolveResult, reject) => {
    const env = { ...process.env, ...gitDirectoryEnvironment, GIT_TERMINAL_PROMPT: '0', ...execution?.env, LANG: 'C', LC_ALL: 'C' };
    const child = spawn(gitReadExecutable(args, env), args, {
      cwd,
      detached: process.platform !== 'win32',
      stdio: ['pipe', 'pipe', 'pipe'],
      env,
    });
    let stdout = '';
    let stderr = '';
    let bytes = 0;
    let stopped: string | undefined;
    let forceStop: ReturnType<typeof setTimeout> | undefined;
    const killGroup = (signal: NodeJS.Signals) => {
      try {
        if (child.pid && process.platform !== 'win32') process.kill(-child.pid, signal);
        else child.kill(signal);
      } catch {
        /* 进程可能已经退出。 */
      }
    };
    const stop = (reason: string) => {
      if (stopped) return;
      stopped = reason;
      if (execution?.gracefulStop) {
        // Let fetch release its reference locks before the foreground action takes over.
        killGroup('SIGTERM');
        forceStop = setTimeout(() => killGroup('SIGKILL'), 1000);
      } else {
        killGroup('SIGKILL');
      }
    };
    const cancel = () => stop('Git 操作已中止。');
    const timer = setTimeout(() => stop('ETIMEDOUT: Git 操作超时。'), execution?.timeoutMs ?? 120_000);
    execution?.signal?.addEventListener('abort', cancel, { once: true });
    if (execution?.signal?.aborted) cancel();
    const cleanup = () => {
      clearTimeout(timer);
      clearTimeout(forceStop);
      execution?.signal?.removeEventListener('abort', cancel);
    };
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    if (input !== undefined) {
      child.stdin.setDefaultEncoding('utf8');
      child.stdin.end(input);
    } else {
      child.stdin.end();
    }
    const append = (text: string, error: boolean) => {
      bytes += Buffer.byteLength(text);
      if (!execution?.onOutput && bytes > 10 * 1024 * 1024) {
        stop('Git 输出超过 10 MB 上限。');
        return;
      }
      if (error) stderr = (stderr + text).slice(execution?.onOutput ? -65_536 : 0);
      else stdout = (stdout + text).slice(execution?.onOutput ? -65_536 : 0);
      if (execution?.onOutput) {
        try { execution.onOutput(redactGitOutput(text)); }
        catch { stop('无法记录 Git 操作进度，请检查本地存储。'); }
      }
    };
    child.stdout.on('data', (text: string) => append(text, false));
    child.stderr.on('data', (text: string) => append(text, true));
    child.once('error', (error) => {
      cleanup();
      reject(classifyGitCommandFailure(args, error));
    });
    child.once('close', (code) => {
      cleanup();
      if (stopped || code !== 0)
        reject(classifyGitCommandFailure(args, Object.assign(new Error(stopped ?? (stderr || `Git 命令退出码：${code}`)), { interrupted: Boolean(stopped), stdout, stderr, exitCode: code })));
      else resolveResult({ stdout, stderr });
    });
  });
}

/** 命令仅用于展示；参数按 shell 单引号转义，敏感信息先经过统一脱敏。 */
function formatGitCommand(args: string[], hasInput: boolean): string {
  /** 保留参数边界，避免空格、引号或命令替换字符改变展示语义。 */
  const words = args.map((argument) => {
    /** 凭据不进入耐久账本，真实执行仍使用未经修改的参数。 */
    const safe = redactGitOutput(argument);
    return /^[A-Za-z0-9_./:@%+=,-]+$/u.test(safe) ? safe : `'${safe.replaceAll("'", "'\\''")}'`;
  });
  return `git ${words.join(' ')}${hasInput ? ' # 通过标准输入传入内容' : ''}`;
}

/** 只在 Git 命令边界解释 Git 自身的固定诊断，不从任意界面文案推测失败原因。 */
export function classifyGitCommandFailure(args: string[], error: unknown): Error & { code: string; details?: string } {
  const candidate = (error && typeof error === 'object' ? error : {}) as { code?: unknown; message?: unknown; stdout?: unknown; stderr?: unknown; interrupted?: unknown; exitCode?: unknown };
  const stdout = typeof candidate.stdout === 'string' ? redactGitOutput(candidate.stdout) : '';
  const stderr = typeof candidate.stderr === 'string' ? redactGitOutput(candidate.stderr) : '';
  const message = typeof candidate.message === 'string' ? redactGitOutput(candidate.message) : 'Git 命令执行失败。';
  const output = [stderr, stdout, message].filter(Boolean).join('\n');
  let code = 'ASTRAGIT_GIT_COMMAND_FAILED';
  let summary = 'Git 命令未完成，请查看详情并刷新仓库状态。';
  // 仅这些 Git 明确保护性拒绝的场景能声明本条命令在写入前被阻止。
  let operationStatus: 'failed_before_write' | 'unknown_after_write' = 'unknown_after_write';
  if (/^ASTRAGIT_GIT_HOOK_SELECTION_CHANGED:/mu.test(stderr)) { code = 'ASTRAGIT_GIT_HOOK_SELECTION_CHANGED'; summary = '提交 Hook 暂存了未勾选的文件，本次提交已被阻止。请调整 Hook 或重新确认提交范围。'; }
  else if (/^ASTRAGIT_GIT_HOOK_REJECTED:/mu.test(stderr)) { code = 'ASTRAGIT_GIT_HOOK_REJECTED'; summary = 'Git Hook 检查未通过，本次提交已被阻止。请查看详情并修复检查结果。'; }
  else if (candidate.code === 'ENOENT') { code = 'ASTRAGIT_GIT_EXECUTABLE_MISSING'; summary = '找不到 Git 程序，请检查安装和程序路径。'; operationStatus = 'failed_before_write'; }
  else if (candidate.code === 'EACCES' || candidate.code === 'EPERM') { code = candidate.code; summary = '系统拒绝执行 Git，请检查 Git 程序和仓库访问权限。'; operationStatus = 'failed_before_write'; }
  else if (/cannot (?:exec|run) [^\r\n]*\/astragit-system-proxy-[A-Za-z0-9]{6}\/ssh[^\r\n]*: No such file or directory/u.test(stderr)) { code = 'ASTRAGIT_GIT_SSH_HELPER_MISSING'; summary = '应用的临时 SSH 代理已失效，无法建立本次连接。请完全退出 AstraGit 后重新打开，再刷新并核对远端状态后重试。'; }
  else if (/^nc: Proxy error: "HTTP\/1\.[01] 200(?: [^"\r\n]*)?"\s*$/mu.test(stderr)) { code = 'ASTRAGIT_GIT_SSH_PROXY_PROTOCOL'; summary = 'SSH 代理客户端拒绝了成功的连接响应（HTTP 200），存在握手协议兼容问题。请更新 AstraGit；若使用自定义 ProxyCommand，请检查其代理客户端。'; }
  else if (/^nc: (?:Proxy error: "[^\r\n]+"|proxy read(?: too long|: [^\r\n]+)?|connection failed, SOCKS error \d+)\r?$/mu.test(stderr)) { code = 'ASTRAGIT_GIT_SSH_PROXY_FAILED'; summary = 'SSH 代理未能建立连接，请检查代理服务、认证和目标地址，并查看详情中的代理响应。'; }
  else if (/ETIMEDOUT:/u.test(message)) { code = 'ASTRAGIT_GIT_TIMEOUT'; summary = 'Git 操作超时，尚未确认执行结果，请刷新状态后检查。'; }
  else if (/Unable to create [^\n]*\.lock[^\n]*File exists|Another git process seems to be running/iu.test(output)) { code = 'ASTRAGIT_GIT_INDEX_LOCKED'; summary = '仓库存在 Git 锁，请确认其他 Git 操作已结束后再重试。'; operationStatus = 'failed_before_write'; }
  else if (/index file (?:smaller than expected|corrupt)|(?:bad|invalid) (?:index|signature)|index.*signature/iu.test(output)) { code = 'ASTRAGIT_GIT_INDEX_CORRUPT'; summary = 'Git 暂存区索引无法读取，请保留工作区文件并核对索引和操作结果。'; }
  else if (args.includes('rm') && args.includes('--cached') && /staged content different from both|changes staged in the index/iu.test(output)) { code = 'ASTRAGIT_GIT_STOP_TRACKING_STAGED'; summary = '所选文件的暂存版本与磁盘及 HEAD 不同，请核对后决定是否强制移除索引；磁盘文件保留。'; operationStatus = 'failed_before_write'; }
  else if (args[0] === 'merge' && /^fatal: Not possible to fast-forward, aborting\.?$/imu.test(stderr)) { code = 'ASTRAGIT_GIT_MERGE_FF_ONLY'; summary = '当前分支已经分叉，Git 的仅快进配置拒绝了合并。请查看历史并在合并选项中确认是否允许创建合并提交。'; operationStatus = 'failed_before_write'; }
  else if (/Author identity unknown|Committer identity unknown|unable to auto-detect email address|empty ident name/iu.test(output)) { code = 'ASTRAGIT_GIT_IDENTITY_REQUIRED'; summary = 'Git 提交身份未配置，请设置用户名和邮箱后重试。'; operationStatus = 'failed_before_write'; }
  else if (/nothing to commit|no changes added to commit|nothing added to commit/iu.test(output)) { code = 'ASTRAGIT_GIT_NOTHING_TO_COMMIT'; summary = '没有可提交的暂存内容，请先选择并暂存需要提交的更改。'; operationStatus = 'failed_before_write'; }
  else if (args[0] === 'branch' && /^error: the branch [^\n]+ is not fully merged\.?$/imu.test(stderr)) { code = 'ASTRAGIT_GIT_BRANCH_NOT_MERGED'; summary = '分支尚未合入，普通删除已被阻止。请先核对提交，确认舍弃后可选择强制删除。'; operationStatus = 'failed_before_write'; }
  else if (args[0] === 'branch' && /^error: cannot delete branch [^\n]+(?:used by worktree|checked out)/imu.test(stderr)) { code = 'ASTRAGIT_GIT_BRANCH_IN_USE'; summary = '分支正在工作区中使用，请先到对应工作区切换分支。'; operationStatus = 'failed_before_write'; }
  else if (/unmerged files|you need to resolve your current index first|needs merge|Committing is not possible because you have unmerged files/iu.test(output)) { code = 'ASTRAGIT_GIT_UNMERGED_FILES'; summary = '仓库还有未解决的冲突，请处理冲突并暂存解决结果后再继续。'; operationStatus = 'failed_before_write'; }
  else if (/You have not concluded your merge|rebase-merge directory|rebase-apply directory|cannot (?:merge|pull).*MERGE_HEAD/iu.test(output)) { code = 'ASTRAGIT_GIT_INTEGRATION_ACTIVE'; summary = '上一次合并或变基尚未结束，请先继续或中止该操作。'; operationStatus = 'failed_before_write'; }
  else if (/Entry [\s\S]*not uptodate\. Cannot merge\./u.test(output)) { code = 'ASTRAGIT_GIT_INDEX_ENTRY_NOT_UPTODATE'; summary = 'Git 拒绝更新某些暂存条目，请检查文件状态及 assume-unchanged/skip-worktree 标记，并刷新核对执行结果。'; }
  else if (/local changes[\s\S]*would be overwritten|untracked working tree files would be overwritten|cannot (?:pull|rebase)[^\n]*unstaged changes|index contains uncommitted changes|Please commit or stash them/iu.test(output)) { code = 'ASTRAGIT_GIT_LOCAL_CHANGES_BLOCKED'; summary = '本地更改阻止了操作，请先提交或贮藏相关更改，再重试。'; operationStatus = 'failed_before_write'; }
  else if (/^fatal: Unable to persist credentials with the 'wincredman' credential store\.?\s*$/imu.test(stderr)) { code = 'ASTRAGIT_GIT_WINDOWS_CREDENTIAL_STORE'; summary = '当前 Windows 会话无法使用 Git 凭据库，请登录 Git 远端后重试。'; }
  else if (/Authentication failed|Permission denied \(publickey|could not read (?:Username|Password)|terminal prompts disabled|HTTP Basic: Access denied/iu.test(output)) { code = 'ASTRAGIT_GIT_AUTH_REQUIRED'; summary = '远程仓库未接受当前凭据，请检查账号、SSH 密钥或访问权限。'; }
  else if (/^fatal: unable to access [^\n]+: (?:The requested URL returned error: 502|CONNECT tunnel failed, response 502|Received HTTP code 502 from proxy after CONNECT)\s*$/imu.test(stderr) || /^error: RPC failed; HTTP 502\b/imu.test(stderr)) {
    code = 'ASTRAGIT_GIT_HTTP_502';
    summary = 'Git 请求收到 HTTP 502（Bad Gateway）。请检查代理和 Git 服务器的连接。';
  }
  else if (/Could not resolve host|Could not resolve hostname|Failed to connect to|Connection (?:timed out|refused|reset|closed by)|network is unreachable/iu.test(output)) { code = 'ASTRAGIT_GIT_NETWORK_FAILED'; summary = '无法连接远程仓库，请检查远程地址和网络后重试。'; }
  else if (args.includes('push') && /\[rejected\][^\n]*\((?:non-fast-forward|fetch first|stale info)\)/iu.test(output)) { code = 'ASTRAGIT_GIT_PUSH_NON_FAST_FORWARD'; summary = '远程分支已有不同的提交，推送被拒绝。请先抓取并核对差异。'; }
  else if (args.includes('push') && /\[remote rejected\]/iu.test(output)) { code = 'ASTRAGIT_GIT_REMOTE_REJECTED'; summary = '远程仓库拒绝了推送，请查看服务器返回的原因。'; }
  else if (/gpg failed to sign|Couldn't load public key|signing failed/iu.test(output)) { code = 'ASTRAGIT_GIT_SIGNING_FAILED'; summary = '提交签名失败，请检查 Git 签名工具和密钥配置。'; }
  else if (/(?:hooks\/[^\n]+|husky[^\n]*|(?:pre-commit|pre-merge-commit|pre-rebase|commit-msg) hook)[^\n]*(?:failed|not found|exit(?:ed)?[^\n]*[1-9]|declined|refused)/iu.test(output)) { code = 'ASTRAGIT_GIT_HOOK_REJECTED'; summary = 'Git Hook 检查未通过，请查看详情并修复检查结果。'; }
  const command = formatGitCommand(args, false);
  return Object.assign(gitCoreError(code, summary, [`$ ${command}`, output].join('\n')), {
    command, stdout, stderr, operationStage: 'command', operationStatus,
    ...(candidate.interrupted ? { interrupted: true } : {}),
    ...(typeof candidate.exitCode === 'number' ? { exitCode: candidate.exitCode } : {}),
  });
}

async function runGit(cwd: string, args: string[], input?: string | Uint8Array): Promise<GitRunnerResult> {
  return defaultGitCommandRunner(cwd, args, input);
}

/** 合并类命令遇到真实冲突时保留现场并返回输出；其他失败仍按错误处理。 */
async function runGitPreservingConflict(cwd: string, args: string[], skippedStep?: GitWritePreview, input?: string | Uint8Array): Promise<GitRunnerResult> {
  const before = await getGitStatus(cwd);
  if (before.conflictFiles.length && !skippedStep) throw Object.assign(gitCoreError('ASTRAGIT_GIT_UNMERGED_FILES', '仓库还有未解决的冲突，请先处理并暂存冲突文件后再继续。', before.conflictFiles.join('\n')), { operationStage: 'preflight', operationStatus: 'failed_before_write', affectedFiles: before.conflictFiles.slice(0, 200), affectedFileCount: before.conflictFiles.length });
  try {
    return await defaultGitCommandRunner(cwd, args, input);
  } catch (error) {
    if (projectGitExecution.getStore()?.signal?.aborted || (error as { interrupted?: boolean }).interrupted) throw error;
    const status = await getGitStatus(cwd).catch(() => emptyGitStatus());
    if (status.conflictFiles.length === 0) {
      let commandIndex = 0; while (args[commandIndex] === '-c') commandIndex += 2;
      if (args[commandIndex] === 'am' && await readIntegrationState(cwd).catch(() => null) === 'am') {
        if (['ASTRAGIT_GIT_IDENTITY_REQUIRED', 'ASTRAGIT_GIT_HOOK_REJECTED'].includes((error as { code?: string }).code ?? '')) throw Object.assign(error as object, { operationStatus: 'unknown_after_write', operationStage: 'integration' });
        throw Object.assign(gitCoreError('ASTRAGIT_GIT_MAILBOX_PAUSED', '邮件补丁导入已暂停，之前的提交可能已经完成。请核对当前状态并继续、跳过或终止。', gitErrorOutput(error)), { cause: error, operationStatus: 'unknown_after_write', operationStage: 'integration' });
      }
      if ((error as { code?: string }).code === 'ASTRAGIT_GIT_LOCAL_CHANGES_BLOCKED') Object.assign(error as object, gitOverwriteFiles(gitErrorOutput(error), before.fileStatuses.flatMap(file => [file.path, ...(file.originalPath ? [file.originalPath] : [])])));
      throw error;
    }
    const candidate = error as { stdout?: unknown; stderr?: unknown; message?: unknown };
    if (skippedStep) {
      // Existing conflicts cannot prove that --skip reached the next step. A lock
      // or precondition error must remain a failure, even if the old index is UU.
      const kind = skippedStep.integrationState;
      const next = kind && kind !== 'merge' ? await getProjectGitSkipPreview(cwd, kind).catch(() => null) : null;
      const diagnostics = `${candidate.stdout ?? ''}\n${candidate.stderr ?? ''}`;
      if (!next || next.integrationStepFingerprint === skippedStep.integrationStepFingerprint || !/^CONFLICT(?:\s*\(|:)|^error: could not (?:apply|revert) [a-f0-9]+/mu.test(diagnostics)) throw error;
    }
    return {
      stdout: typeof candidate.stdout === 'string' ? candidate.stdout : '',
      stderr: typeof candidate.stderr === 'string' ? candidate.stderr : typeof candidate.message === 'string' ? candidate.message : 'Git operation stopped on conflicts.',
      operationStage: 'integration',
    };
  }
}

async function requireGitStdout(cwd: string, args: string[]): Promise<string> {
  return (await runGit(cwd, args)).stdout.trim();
}

async function resolveCommit(cwd: string, ref: string, signal?: AbortSignal): Promise<string> {
  const normalized = requireSafeGitText(ref, 'Git revision');
  const read = () => requireGitStdout(cwd, ['rev-parse', '--verify', '--end-of-options', `${normalized}^{commit}`]);
  try {
    return await (signal ? projectGitExecution.run({ ...projectGitExecution.getStore(), signal }, read) : read());
  } catch {
    signal?.throwIfAborted();
    throw gitCoreError('ASTRAGIT_GIT_REF_NOT_FOUND', `Git ref does not resolve to a commit: ${normalized}`);
  }
}

async function assertNamedBranchExists(cwd: string, branchName: string, label = 'branch name'): Promise<string> {
  const branch = await assertGitBranchFormat(cwd, branchName, label);
  const exists = await readGitStdout(cwd, ['show-ref', '--verify', '--hash', localBranchRef(branch)]);
  if (!exists) throw gitCoreError('ASTRAGIT_GIT_BRANCH_NOT_FOUND', `Local branch does not exist: ${branch}`);
  return branch;
}

async function readCommitIfPresent(cwd: string, ref: string): Promise<string | null> {
  const stdout = await readGitStdout(cwd, ['rev-parse', '--verify', `${ref}^{commit}`]);
  return /^[0-9a-f]{40,64}$/u.test(stdout) ? stdout : null;
}

/** 校验工作区相对路径并保留原始文件名，首尾空白也是合法路径的一部分。 */
function requireSafeWorkspacePath(value: string): string {
  if (!value || isAbsolute(value) || value === '..' || value.startsWith(`..${sep}`) || relative('.', value).startsWith(`..${sep}`) || value.includes('\0')) {
    throw gitCoreError('ASTRAGIT_GIT_PATH_INVALID', `Invalid workspace-relative path: ${value}`);
  }
  return value;
}

/** 统一 macOS 等系统上的符号链接路径，避免同一 worktree 因 /tmp 与 /private/tmp 被误判。 */
function canonicalFilesystemPath(value: string): string {
  try {
    return realpathSync(value);
  } catch {
    return resolve(value);
  }
}

function isPathInside(root: string, candidate: string): boolean {
  const relativePath = relative(resolve(root), resolve(candidate));
  return relativePath === '' || (relativePath !== '..' && !relativePath.startsWith(`..${sep}`) && !isAbsolute(relativePath));
}

function diffSummaryFromText(diffText: string): GitDiffSummary {
  const fileDiffs = parseGitUnifiedDiff(diffText);
  return {
    isRepository: true,
    files: Array.from(new Set(fileDiffs.flatMap((file) => [file.newPath || file.oldPath]).filter(Boolean))),
    diffText,
    fileDiffs,
  };
}

/** 只清洗操作诊断；不改写用户文件和差异正文。 */
export function redactGitOutput(message: string): string {
  return message
    .replace(/(https?:\/\/)[^\s/@]+(?::[^\s/@]*)?@/giu, '$1[已隐藏]@')
    .replace(/\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/giu, '$1 [已隐藏]')
    .replace(/((?:access_token|private_token|token|password|passwd|authorization|client_secret)[=:]\s*)[^\s&]+/giu, '$1[已隐藏]')
    .replace(/\b(?:gh[pousr]_[A-Za-z0-9_]+|github_pat_[A-Za-z0-9_]+|glpat-[A-Za-z0-9_-]+)\b/gu, '[已隐藏]');
}

/** 消息保留错误身份，确保只传递消息的跨进程入口仍能解释原因。 */
function gitCoreError(code: string, message: string, details?: string): Error & { code: string; details?: string } {
  return Object.assign(new Error(redactGitOutput(message.startsWith(`${code}:`) ? message : `${code}: ${message}`)), { code, ...(details ? { details: redactGitOutput(details) } : {}) });
}

/** Clone/init are explicit setup operations, isolated from existing workbench writes. */
export async function setupGitRepository(input: RepositorySetupInput, signal?: AbortSignal, onOutput?: (text: string) => void): Promise<string> {
  return projectGitExecution.run({ signal, onOutput, timeoutMs: 30 * 60_000, env: { GIT_DIR: undefined, GIT_COMMON_DIR: undefined, GIT_WORK_TREE: undefined, GIT_INDEX_FILE: undefined, GIT_OBJECT_DIRECTORY: undefined, GIT_ALTERNATE_OBJECT_DIRECTORIES: undefined, GIT_PREFIX: undefined, GIT_NAMESPACE: undefined } }, async () => {
    signal?.throwIfAborted();
    if (!isAbsolute(input.localPath) || input.localPath.includes('\0') || /[\r\n]/u.test(input.localPath)) throw gitCoreError('ASTRAGIT_REPOSITORY_SETUP_INVALID', '请选择有效的目标绝对目录。');
    const destination = resolve(input.localPath);
    if (destination === dirname(destination)) throw gitCoreError('ASTRAGIT_REPOSITORY_SETUP_INVALID', '请选择具体的仓库文件夹。');
    if (input.kind !== 'clone' && input.kind !== 'init') throw gitCoreError('ASTRAGIT_REPOSITORY_SETUP_INVALID', '请选择克隆或初始化。');
    if (input.kind === 'clone') {
      const issue = gitRemoteAddressIssue(input.source ?? '');
      if (issue) throw gitCoreError(issue === 'credentials' ? 'ASTRAGIT_GIT_REMOTE_CREDENTIALS_IN_URL' : 'ASTRAGIT_GIT_REMOTE_URL_INVALID', issue === 'credentials' ? '请使用不包含密码、令牌或查询参数的仓库地址，通过系统 Git 凭据助手认证。' : '仓库地址无效。');
    }
    if (input.depth !== undefined && (!Number.isSafeInteger(input.depth) || input.depth < 1 || input.depth > 1_000_000)) throw gitCoreError('ASTRAGIT_REPOSITORY_SETUP_INVALID', '浅克隆深度必须为正整数。');
    let ancestor = dirname(destination);
    while (!(await lstat(ancestor).catch(error => { if (error.code === 'ENOENT') return null; throw error; }))) {
      const parent = dirname(ancestor); if (parent === ancestor) break; ancestor = parent;
    }
    if (!(await lstat(await realpath(ancestor))).isDirectory()) throw gitCoreError('ASTRAGIT_PROJECT_PATH_INVALID', '目标的父路径必须是文件夹。');
    const branch = input.branch?.trim() || (input.kind === 'init' ? 'main' : '');
    if (branch) await assertGitBranchFormat(ancestor, branch, 'initial branch');
    const existing = await lstat(destination).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
    if (existing) {
      const directory = await realpath(destination);
      if (!(await lstat(directory)).isDirectory()) throw gitCoreError('ASTRAGIT_PROJECT_PATH_INVALID', '目标必须是文件夹。');
      if (input.kind === 'clone' && (await readdir(directory)).length) throw gitCoreError('ASTRAGIT_CLONE_DESTINATION_NOT_EMPTY', '克隆目标目录不是空目录，请选择新目录或空目录。');
      if (input.kind === 'init' && await lstat(join(directory, '.git')).catch(error => { if (error.code === 'ENOENT') return null; throw error; })) throw gitCoreError('ASTRAGIT_REPOSITORY_ALREADY_INITIALIZED', '该目录已包含 Git 仓库，请直接打开。');
      if (input.kind === 'init' && await readGitStdout(directory, ['rev-parse', '--is-bare-repository']) === 'true') throw gitCoreError('ASTRAGIT_REPOSITORY_ALREADY_INITIALIZED', '该目录已经是裸仓库，请选择其他目录。');
    }
    signal?.throwIfAborted();
    await mkdir(dirname(destination), { recursive: true });
    const args = input.kind === 'clone'
      ? ['clone', '--progress', ...(input.recursive ? ['--recurse-submodules'] : []), ...(input.depth ? ['--depth', String(input.depth)] : []), ...(branch ? ['--branch', branch] : []), '--', input.source!, destination]
      : ['init', `--initial-branch=${branch}`, '--', destination];
    await runGit(dirname(destination), args);
    signal?.throwIfAborted();
    const context = await getGitRepositoryContext(destination);
    if (!context.isRepository || await realpath(context.topLevel) !== await realpath(destination)) throw gitCoreError('ASTRAGIT_REPOSITORY_SETUP_UNCONFIRMED', '命令已结束，但未能确认目标仓库，请检查目录后再打开。');
    return await realpath(destination);
  });
}

/** 只读获取 Git 状态，不执行提交、回退、合并等高风险写操作。 */
export async function getGitStatus(cwd: string, signal?: AbortSignal): Promise<GitStatusSummary> {
  const state = await readRepositoryStatus(cwd, fileHistoryRuntime(signal));
  if (!state) return emptyGitStatus();
  return { isRepository: true, branch: state.branch, remoteBranches: state.remoteBranches, recentCommits: parseRecentCommits(state.recent), ...parseGitPorcelainStatus(state.porcelain) };
}

export interface ProjectGitInitialChanges {
  repositoryName: string;
  fileStatuses: GitStatusSummary['fileStatuses'];
  conflictFiles: GitStatusSummary['conflictFiles'];
}

/** Read only the changes in the registered root, without walking for other repositories. */
export async function getProjectGitInitialChanges(cwd: string, signal?: AbortSignal): Promise<ProjectGitInitialChanges | null> {
  if (!await hasGitRepositoryMarker(cwd)) return null;
  const porcelain = await readRootWorktreeStatus(cwd, fileHistoryRuntime(signal));
  if (porcelain === null) return null;
  const { fileStatuses, conflictFiles } = parseGitPorcelainStatus(porcelain);
  return { repositoryName: basename(cwd), fileStatuses, conflictFiles };
}

async function readIndexEntries(cwd: string): Promise<string> {
  // Stage entries include names, modes, blob identities and unresolved stages.
  // Reading them does not create trees or alter the user's index.
  return requireGitStdout(cwd, ['ls-files', '--stage', '-z']);
}

function indexFingerprintFor(entries: string): string {
  return createHash('sha256').update(entries).digest('hex');
}

async function readProjectGitIndexFingerprint(cwd: string): Promise<string> {
  return indexFingerprintFor(await readIndexEntries(cwd));
}

export async function getProjectGitRepositorySettings(cwd: string) {
  const context = await getGitRepositoryContext(cwd);
  if (!context.isRepository) throw gitCoreError('ASTRAGIT_GIT_REPOSITORY_REQUIRED', '所选目录不是 Git 仓库。');
  return readRepositorySettings(args => runGit(context.topLevel, args), redactGitOutput);
}

export async function getProjectGitFileLocation(cwd: string, path: string, intent: GitFileIntent) {
  const context = await getGitRepositoryContext(cwd);
  if (!context.isRepository) throw gitCoreError('ASTRAGIT_GIT_REPOSITORY_REQUIRED', '所选目录不是 Git 仓库。');
  if (path) gitFileSelection([path]);
  if (intent === 'edit-ignore-rule') {
    await requireIgnoredSelection(context.topLevel, [path], (args, input) => runGit(context.topLevel, args, input));
    const match = (await gitIgnoreMatches([path], (args, input) => runGit(context.topLevel, args, input))).get(path.replace(/\/$/u, ''));
    if (!match) throw branchManagementFailure('ASTRAGIT_GIT_IGNORED_PATH_CHANGED', '忽略规则已变化，请刷新后重新选择。');
    const target = await realpath(resolve(context.topLevel, match.source));
    if (!(await lstat(target)).isFile()) throw gitCoreError('ASTRAGIT_GIT_IGNORE_FILE_INVALID', '匹配规则的来源不是普通文件。');
    return { path: target, isDirectory: false, missingFile: false };
  }
  const [entries, status] = await Promise.all([runGit(context.topLevel, ['ls-files', '--cached', '--others', '--exclude-standard', '-z']), getGitStatus(context.topLevel)]);
  const known = [...entries.stdout.split('\0').filter(Boolean), ...status.fileStatuses.map(file => file.path)];
  if (path && !known.some(entry => entry === path || entry.startsWith(`${path}/`)) && (await gitIgnoreMatches([path], (args, input) => runGit(context.topLevel, args, input))).has(path.replace(/\/$/u, ''))) known.push(path);
  return resolveGitFileLocation(context.topLevel, path, intent, known);
}

export async function getProjectGitIgnorePreview(cwd: string, scope: GitIgnoreScope, signal?: AbortSignal, env?: NodeJS.ProcessEnv) {
  const execution = projectGitExecution.getStore();
  return projectGitExecution.run({ ...execution, env: { ...execution?.env, ...env, GIT_OPTIONAL_LOCKS: '0' }, signal: signal ?? execution?.signal }, async () => {
    const context = await getGitRepositoryContext(cwd);
    if (!context.isRepository) throw branchManagementFailure('ASTRAGIT_GIT_REPOSITORY_REQUIRED', '所选目录不是 Git 仓库。');
    return readGitIgnorePreview(context.topLevel, scope, args => runGit(context.topLevel, args), { ...process.env, ...execution?.env, ...env }, signal ?? execution?.signal);
  });
}

function interactiveGitRun(cwd: string) {
  const execution = projectGitExecution.getStore();
  return (args: string[], input?: string, env?: NodeJS.ProcessEnv) => projectGitExecution.run({ ...execution, env: { ...execution?.env, ...env } }, () => runGit(cwd, args, input));
}

export async function getProjectGitInteractiveRebasePreview(cwd: string, baseRef: string, ontoRef?: string, signal?: AbortSignal) {
  const execution = projectGitExecution.getStore();
  return projectGitExecution.run({ ...execution, signal: signal ?? execution?.signal, env: { ...execution?.env, GIT_OPTIONAL_LOCKS: '0' } }, async () => {
    const context = await getGitRepositoryContext(cwd);
    if (!context.isRepository) throw branchManagementFailure('ASTRAGIT_GIT_REPOSITORY_REQUIRED', '所选目录不是 Git 仓库。');
    const preview = await readInteractiveRebasePreview(context.topLevel, { ...context, integrationState: await readIntegrationState(context.topLevel) }, baseRef, ontoRef, interactiveGitRun(context.topLevel), signal ?? execution?.signal);
    const after = await getGitRepositoryContext(context.topLevel);
    if (after.headSha !== context.headSha || after.branch !== context.branch || after.detached !== context.detached || await readIntegrationState(context.topLevel)) throw branchManagementFailure('ASTRAGIT_GIT_REBASE_PREVIEW_CHANGED', '读取期间分支或整合状态已变化，请重新载入。');
    return preview;
  });
}

async function runInteractiveRebaseControl(cwd: string, operation: 'continue' | 'skip' | 'abort', action: ProjectGitAction['type'], skippedStep?: GitWritePreview) {
  const control = await prepareInteractiveRebaseControl(cwd, operation, interactiveGitRun(cwd));
  const execution = projectGitExecution.getStore(); let output: GitRunnerResult;
  try { output = await projectGitExecution.run({ ...execution, env: { ...execution?.env, ...control.env }, timeoutMs: 30 * 60_000 }, () => operation === 'abort' ? runGit(cwd, control.args) : runGitPreservingConflict(cwd, control.args, skippedStep)); }
  finally { await control.cleanup?.().catch(() => undefined); }
  return finishProjectGitAction(cwd, action, output);
}

function fileHistoryRuntime(signal?: AbortSignal) {
  const execution = projectGitExecution.getStore();
  return { env: execution?.env, signal: signal ?? execution?.signal, parseDiff: diffSummaryFromText };
}
export function getProjectGitArchivePreview(cwd: string, input: unknown, signal?: AbortSignal) { return readGitArchivePreview(cwd, input, fileHistoryRuntime(signal)); }
export function getProjectGitCommitReplayPreview(cwd: string, input: GitCommitReplayInput, signal?: AbortSignal, includeAllFiles = false) {
  const execution = projectGitExecution.getStore();
  return projectGitExecution.run({ ...execution, signal: signal ?? execution?.signal }, async () => {
    const context = await getGitRepositoryContext(cwd, signal);
    if (!context.isRepository) throw gitCommitReplayFailure('INVALID', '所选位置不是可用的 Git 仓库。');
    return readGitCommitReplayPreview(context.topLevel, input, context, await readIntegrationState(context.topLevel), { ...fileHistoryRuntime(signal), includeAllFiles });
  });
}
export function getProjectGitCommitReplaySeriesPreview(cwd: string, input: GitCommitReplaySeriesInput, signal?: AbortSignal) {
  const execution = projectGitExecution.getStore();
  return projectGitExecution.run({ ...execution, signal: signal ?? execution?.signal }, () => readGitCommitReplaySeriesPreview(cwd, input, fileHistoryRuntime(signal)));
}
export function writeProjectGitArchive(cwd: string, input: unknown, destination: import('node:stream').Writable, signal?: AbortSignal) { return writeGitArchive(cwd, input, destination, fileHistoryRuntime(signal)); }
async function historySearchRead<T>(read: () => Promise<T>): Promise<T> {
  try { return await read(); }
  catch (error) {
    if (error instanceof Error && 'code' in error && typeof error.code === 'string' && error.code.startsWith('ASTRAGIT_GIT_FILE_HISTORY_')) error.code = error.code.replace('ASTRAGIT_GIT_FILE_HISTORY_', 'ASTRAGIT_GIT_HISTORY_QUERY_');
    throw error;
  }
}
export function getProjectGitHistorySearchScope(cwd: string, ref?: string, signal?: AbortSignal, scope?: GitHistorySearchQuery['scope']) {
  return historySearchRead(() => captureHistorySearchScope(cwd, ref, fileHistoryRuntime(signal), scope));
}
export function readProjectGitHistoryPage(cwd: string, scope: GitHistorySearchScope | undefined, query: GitHistorySearchQuery, offset: number, signal?: AbortSignal) {
  return historySearchRead(() => searchHistoryScope(cwd, scope, query, offset, fileHistoryRuntime(signal)));
}
export async function queryProjectGitHistoryScope(cwd: string, scope: GitHistorySearchScope, query: GitHistorySearchQuery, offset: number, signal?: AbortSignal) {
  return (await readProjectGitHistoryPage(cwd, scope, query, offset, signal)).page;
}
export function getProjectGitTrackedFiles(cwd: string, query: GitTrackedFileQuery = {}, signal?: AbortSignal) { return readTrackedFiles(cwd, query, fileHistoryRuntime(signal)); }
export function getProjectGitFileHistory(cwd: string, query: GitFileHistoryQuery, signal?: AbortSignal) { return readFileHistory(cwd, query, fileHistoryRuntime(signal)); }
export function getProjectGitFileRevision(cwd: string, query: GitFileRevisionQuery, signal?: AbortSignal) { return readFileRevision(cwd, query, fileHistoryRuntime(signal)); }
async function patchRead<T>(read: () => Promise<T>): Promise<T> {
  try { return await read(); }
  catch (error) {
    if (error instanceof Error && 'code' in error && typeof error.code === 'string' && error.code.startsWith('ASTRAGIT_GIT_FILE_HISTORY_')) error.code = error.code.replace('ASTRAGIT_GIT_FILE_HISTORY_', 'ASTRAGIT_GIT_PATCH_READ_');
    if (error && typeof error === 'object') Object.assign(error, { operationStatus: 'failed_before_write' });
    throw error;
  }
}
export function getProjectGitPatchPreview(cwd: string, input: GitPatchInput, signal?: AbortSignal) { return patchRead(() => readPatchPreview(cwd, input, fileHistoryRuntime(signal))); }
export function getProjectGitPatchExport(cwd: string, input: GitPatchExportInput, signal?: AbortSignal) { return patchRead(() => exportGitPatch(cwd, input, fileHistoryRuntime(signal))); }

function externalToolRuntime(cwd: string, signal?: AbortSignal) {
  const execution = projectGitExecution.getStore();
  return { signal: signal ?? execution?.signal, env: { ...process.env, ...execution?.env }, redact: redactGitOutput,
    sources: (path: string, input: GitExternalToolInput, stashUntracked = false) => projectGitExecution.run({ ...execution, signal: signal ?? execution?.signal, env: { ...execution?.env, GIT_OPTIONAL_LOCKS: '0' } }, () => getGitFilePreviewSources(cwd, { ...input, path, allowSpecial: true, stashUntracked })) };
}
async function lfsRead<T>(read: () => Promise<T>): Promise<T> {
  try { return await read(); } catch (error) {
    const value = error as { code?: string; details?: string; message?: string };
    if (value.code?.startsWith('ASTRAGIT_GIT_FILE_HISTORY_')) throw Object.assign(branchManagementFailure('ASTRAGIT_GIT_LFS_READ', '无法完整读取 Git LFS 状态，请检查工具版本与 Git 详情。'), { details: redactGitOutput(value.details ?? value.message ?? ''), cause: error });
    throw error;
  }
}
export function getProjectGitLfsState(cwd: string, signal?: AbortSignal) { return lfsRead(() => readGitLfsState(cwd, { ...fileHistoryRuntime(signal), redact: redactGitOutput })); }
async function flowRead<T>(read: () => Promise<T>): Promise<T> {
  try { return await read(); } catch (error) {
    const value = error as { code?: string; details?: string; message?: string };
    if (value.code?.startsWith('ASTRAGIT_GIT_FILE_HISTORY_')) throw Object.assign(branchManagementFailure('ASTRAGIT_GIT_FLOW_READ', '无法完整读取 Git Flow 状态，请检查工具与仓库详情。'), { details: redactGitOutput(value.details ?? value.message ?? ''), cause: error });
    throw error;
  }
}
export function getProjectGitFlowState(cwd: string, signal?: AbortSignal) { return flowRead(() => readGitFlowState(cwd, { ...fileHistoryRuntime(signal), redact: redactGitOutput })); }
export function getProjectGitFlowPreview(cwd: string, change: GitFlowChange, signal?: AbortSignal) { return flowRead(() => previewGitFlow(cwd, change, { ...fileHistoryRuntime(signal), redact: redactGitOutput })); }
async function lineRead<T>(read: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  try { return await read(); } catch (error) {
    if (signal?.aborted || fileHistoryRuntime(signal).signal?.aborted) throw Object.assign(new Error('逐行差异读取已取消。'), { code: 'ASTRAGIT_CANCELLED', operationStatus: 'failed_before_write', operationStage: 'preflight' });
    const value = error as { code?: unknown; details?: string; message?: string };
    if (typeof value?.code === 'string' && value.code.startsWith('ASTRAGIT_GIT_LINES_')) throw error;
    throw Object.assign(new Error('无法完整读取逐行差异，请重新读取或使用整文件操作。'), { code: typeof value?.code === 'string' && value.code.endsWith('TOO_LARGE') ? 'ASTRAGIT_GIT_LINES_TOO_LARGE' : 'ASTRAGIT_GIT_LINES_READ', details: redactGitOutput(value?.details ?? value?.message ?? String(error)), operationStatus: 'failed_before_write', operationStage: 'preflight', cause: error });
  }
}
export function getProjectGitLineDiff(cwd: string, input: GitLineDiffInput, signal?: AbortSignal) { return lineRead(() => readGitLineDiff(cwd, input, fileHistoryRuntime(signal)), signal); }
export async function getProjectGitStagePreview(cwd: string, input: GitStagePreviewInput, signal?: AbortSignal) {
  const runtime = fileHistoryRuntime(signal);
  try { return await readGitStagePreview(cwd, input, runtime); }
  catch (error) {
    if (runtime.signal?.aborted) throw Object.assign(new Error('暂存文件核对已取消。'), { code: 'ASTRAGIT_CANCELLED', operationStatus: 'failed_before_write', operationStage: 'preflight', cause: error });
    if (error && typeof error === 'object') {
      const value = error as { code?: unknown };
      if (typeof value.code === 'string' && value.code.startsWith('ASTRAGIT_GIT_FILE_HISTORY_')) value.code = value.code.endsWith('TOO_LARGE') ? 'ASTRAGIT_GIT_STAGE_TOO_LARGE' : 'ASTRAGIT_GIT_STAGE_READ';
      Object.assign(error, { operationStatus: 'failed_before_write', operationStage: 'preflight' });
    }
    throw error;
  }
}
export function getProjectGitLfsPreview(cwd: string, change: GitLfsChange, signal?: AbortSignal) { return lfsRead(() => previewGitLfs(cwd, change, { ...fileHistoryRuntime(signal), redact: redactGitOutput })); }
async function externalToolRead<T>(read: () => Promise<T>): Promise<T> {
  try { return await read(); } catch (error) {
    const value = error as { code?: string; details?: string; message?: string };
    if (value.code?.startsWith('ASTRAGIT_GIT_FILE_HISTORY_')) throw Object.assign(branchManagementFailure(value.code.endsWith('TOO_LARGE') ? 'ASTRAGIT_GIT_EXTERNAL_TOOL_TOO_LARGE' : 'ASTRAGIT_GIT_EXTERNAL_TOOL_READ', '无法完整读取外部工具配置或所选文件，请核对 Git 详情。'), { details: redactGitOutput(value.details ?? value.message ?? ''), cause: error });
    throw error;
  }
}
export function getProjectGitExternalToolSettings(cwd: string, signal?: AbortSignal) { return externalToolRead(() => readGitExternalToolSettings(cwd, externalToolRuntime(cwd, signal))); }
export function getProjectGitExternalToolPreview(cwd: string, input: GitExternalToolInput, signal?: AbortSignal) { return externalToolRead(() => previewGitExternalTool(cwd, input, externalToolRuntime(cwd, signal))); }
async function runExternalTool(cwd: string, action: Extract<ProjectGitAction, { type: 'external_tool' | 'configure_external_tool' }>) {
  const execution = projectGitExecution.getStore(); const runtime = externalToolRuntime(cwd);
  const run = (args: string[], input?: string, env?: NodeJS.ProcessEnv) => projectGitExecution.run({ ...execution, env: { ...execution?.env, ...env }, timeoutMs: 4 * 60 * 60_000 }, () => runGit(cwd, args, input));
  const result = await externalToolRead(() => action.type === 'configure_external_tool' ? configureGitExternalTool(cwd, action.configuration, action.expectedFingerprint, runtime, run) : executeGitExternalTool(cwd, action.input, action.expectedFingerprint, runtime, run));
  return { ...await finishProjectGitAction(cwd, action.type, result), outcome: 'completed' as const };
}

function submoduleRuntime(signal?: AbortSignal) {
  const execution = projectGitExecution.getStore();
  return { signal: signal ?? execution?.signal, env: { ...process.env, ...execution?.env }, redact: redactGitOutput,
    hiddenChanges: (path: string, head: string) => projectGitExecution.run({ ...execution, signal: signal ?? execution?.signal, env: { ...execution?.env, GIT_OPTIONAL_LOCKS: '0' } }, () => readGitHiddenChanges(path, head, interactiveGitRun(path))) };
}
async function submoduleRead<T>(read: () => Promise<T>): Promise<T> {
  try { return await read(); } catch (error) {
    const value = error as { code?: string; details?: string; message?: string };
    if (value.code?.startsWith('ASTRAGIT_GIT_FILE_HISTORY_')) throw Object.assign(branchManagementFailure('ASTRAGIT_GIT_SUBMODULE_READ', '无法完整读取子模块，请检查 Git 详情并重新载入。'), { details: redactGitOutput(value.details ?? value.message ?? ''), cause: error });
    throw error;
  }
}
export function getProjectGitSubmodules(cwd: string, signal?: AbortSignal) { return submoduleRead(() => readGitSubmodules(cwd, submoduleRuntime(signal))); }
export function getProjectGitSubmodulePreview(cwd: string, change: GitSubmoduleChange, signal?: AbortSignal) { return submoduleRead(() => previewGitSubmodule(cwd, change, submoduleRuntime(signal))); }
async function runSubmoduleChange(cwd: string, change: GitSubmoduleChange, expected: string) {
  const execution = projectGitExecution.getStore();
  const env = change.allowLocal ? gitCommandConfig({ ...process.env, ...execution?.env }, [['protocol.file.allow', 'always']]) : execution?.env;
  return submoduleRead(() => executeGitSubmodule(cwd, change, expected, submoduleRuntime(), args => projectGitExecution.run({ ...execution, env, timeoutMs: 30 * 60_000 }, () => runGit(cwd, args))));
}

async function mailboxGuard(cwd: string) {
  const context = await getGitRepositoryContext(cwd);
  const status = parseGitPorcelainStatus((await runGit(cwd, ['status', '--porcelain=v1', '-z', '--untracked-files=all', '--ignore-submodules=dirty'])).stdout);
  const hidden = context.headSha ? await readGitHiddenChanges(cwd, context.headSha, interactiveGitRun(cwd)) : [];
  return { integration: await readIntegrationState(cwd), changed: [...new Set([...status.fileStatuses.filter(file => file.indexStatus !== '?').map(file => file.path), ...hidden])].sort() };
}
async function mailboxPreview(cwd: string, input: GitMailboxInput, signal?: AbortSignal, expected?: string) {
  const execution = projectGitExecution.getStore();
  return projectGitExecution.run({ ...execution, signal: signal ?? execution?.signal, timeoutMs: 30_000, env: { ...execution?.env, GIT_OPTIONAL_LOCKS: '0' } }, async () => {
    const runtime = fileHistoryRuntime(signal); const guard = () => mailboxGuard(cwd);
    return expected === undefined
      ? { preview: await readMailboxPreview(cwd, input, runtime, guard), args: [] as string[], bytes: Buffer.alloc(0) }
      : prepareMailboxImport(cwd, input, expected, runtime, guard);
  });
}
export async function getProjectGitMailboxPreview(cwd: string, input: GitMailboxInput, signal?: AbortSignal) { return patchRead(async () => (await mailboxPreview(cwd, input, signal)).preview); }

export async function getProjectGitStopTrackingPreview(cwd: string, paths: string[], signal?: AbortSignal) {
  const execution = projectGitExecution.getStore();
  return projectGitExecution.run({ ...execution, env: { ...execution?.env, GIT_OPTIONAL_LOCKS: '0' }, signal: signal ?? execution?.signal }, async () => {
    const context = await getGitRepositoryContext(cwd);
    if (!context.isRepository) throw branchManagementFailure('ASTRAGIT_GIT_REPOSITORY_REQUIRED', '所选目录不是 Git 仓库。');
    const result = await readStopTracking(context.topLevel, { headSha: context.headSha, branch: context.branch, detached: context.detached }, paths, args => runGit(context.topLevel, args));
    const after = await getGitRepositoryContext(context.topLevel);
    if (after.headSha !== context.headSha || after.branch !== context.branch || after.detached !== context.detached) throw branchManagementFailure('ASTRAGIT_GIT_STOP_TRACKING_CHANGED', '读取期间分支已变化，请重新载入确认范围。');
    return result.preview;
  });
}

export async function getProjectGitIgnoredFiles(cwd: string, query: GitIgnoredQuery = {}, signal?: AbortSignal) {
  const execution = projectGitExecution.getStore();
  return projectGitExecution.run({ ...execution, env: { ...execution?.env, GIT_OPTIONAL_LOCKS: '0' }, signal: signal ?? execution?.signal }, async () => {
    const context = await getGitRepositoryContext(cwd);
    if (!context.isRepository) throw branchManagementFailure('ASTRAGIT_GIT_REPOSITORY_REQUIRED', '所选目录不是 Git 仓库。');
    return readIgnoredFiles(context.topLevel, query, (args, input) => runGit(context.topLevel, args, input), signal ?? execution?.signal);
  });
}

export async function getProjectGitResetPreview(cwd: string, revision: string, mode: GitResetMode, signal?: AbortSignal) {
  if (!['soft', 'mixed', 'hard'].includes(mode)) throw branchManagementFailure('ASTRAGIT_GIT_RESET_MODE_INVALID', '重置方式无效。');
  const execution = projectGitExecution.getStore();
  return projectGitExecution.run({ ...execution, signal: signal ?? execution?.signal, env: { ...execution?.env, GIT_OPTIONAL_LOCKS: '0' } }, async () => {
    const context = await getGitRepositoryContext(cwd);
    if (!context.isRepository) throw branchManagementFailure('ASTRAGIT_GIT_REPOSITORY_REQUIRED', '所选目录不是 Git 仓库。');
    const targetSha = await resolveCommit(context.topLevel, revision);
    const preview = await readGitWritePreview(context.topLevel, { headSha: context.headSha, branch: context.branch, detached: context.detached, targetSha, integrationState: await readIntegrationState(context.topLevel) }, mode, args => runGit(context.topLevel, args), signal ?? execution?.signal);
    const after = await getGitRepositoryContext(context.topLevel);
    if (!after.isRepository || after.headSha !== preview.headSha || after.branch !== preview.branch || after.detached !== preview.detached) throw branchManagementFailure('ASTRAGIT_GIT_RESET_PREVIEW_CHANGED', '读取期间当前分支或提交已变化，请重新载入预览。');
    return preview;
  });
}

export async function getProjectGitSkipPreview(cwd: string, kind: 'rebase' | 'cherry_pick' | 'revert' | 'am', signal?: AbortSignal) {
  const execution = projectGitExecution.getStore();
  return projectGitExecution.run({ ...execution, signal: signal ?? execution?.signal, env: { ...execution?.env, GIT_OPTIONAL_LOCKS: '0' } }, async () => {
    if (!['rebase', 'cherry_pick', 'revert', 'am'].includes(kind) || await readIntegrationState(cwd) !== kind) throw branchManagementFailure('ASTRAGIT_GIT_INTEGRATION_CHANGED', '当前整合状态已变化，无法跳过该步骤。');
    const context = await getGitRepositoryContext(cwd);
    const preview = !context.headSha && kind === 'am'
      ? await readGitWritePreview(context.topLevel, { headSha: '', branch: context.branch, detached: context.detached, targetSha: '', integrationState: 'am' }, 'hard', args => runGit(context.topLevel, args), signal)
      : await getProjectGitResetPreview(cwd, requireGitObjectId(context.headSha, 'current HEAD'), 'hard', signal);
    if (preview.integrationState !== kind) throw branchManagementFailure('ASTRAGIT_GIT_INTEGRATION_CHANGED', '当前整合状态已变化，请重新载入。');
    return preview;
  });
}

async function readRemotePushTarget(cwd: string, remote: string): Promise<{ urls: string[]; fingerprint: string }> {
  const { stdout } = await runGit(cwd, ['remote', 'get-url', '--push', '--all', remote]);
  return remotePushTarget(remote, stdout);
}

function remotePushTarget(remote: string, stdout: string) {
  return { urls: stdout.split(/\r?\n/u).filter(Boolean), fingerprint: createHash('sha256').update(JSON.stringify([remote, stdout])).digest('hex') };
}

function tagRuntime(cwd: string, context: GitRepositoryContext, signal?: AbortSignal) {
  const execution = projectGitExecution.getStore();
  return { signal: signal ?? execution?.signal, env: { ...process.env, ...execution?.env }, redact: redactGitOutput, pushTarget: async (remote: string) => {
    if (typeof remote !== 'string' || !remote || remote.trim() !== remote) throw branchManagementFailure('ASTRAGIT_GIT_TAG_QUERY_INVALID', '请选择明确的远程仓库。');
    return readRemotePushTarget(cwd, requireKnownRemote(context, remote));
  } };
}
export async function getProjectGitTags(cwd: string, query: GitTagQuery = {}, signal?: AbortSignal) {
  const execution = projectGitExecution.getStore();
  return projectGitExecution.run({ ...execution, signal: signal ?? execution?.signal, timeoutMs: 30_000, env: { ...execution?.env, GIT_OPTIONAL_LOCKS: '0' } }, async () => {
    const context = await getGitRepositoryContext(cwd); if (!context.isRepository) throw branchManagementFailure('ASTRAGIT_GIT_REPOSITORY_REQUIRED', '请选择有效的 Git 仓库。');
    return readGitTagPage(context.topLevel, query, interactiveGitRun(context.topLevel), tagRuntime(context.topLevel, context, signal));
  });
}
async function resolveTagCommit(cwd: string, revision: string): Promise<string> {
  if (typeof revision !== 'string' || !revision || revision.length > 4096 || revision.includes('\0')) throw branchManagementFailure('ASTRAGIT_GIT_TAG_QUERY_INVALID', '请选择有效的标签目标版本。');
  try { return await requireGitStdout(cwd, ['rev-parse', '--verify', '--end-of-options', `${revision}^{commit}`]); }
  catch (error) {
    const candidate = error as { exitCode?: number; interrupted?: boolean };
    if (candidate.interrupted || ![1, 128].includes(candidate.exitCode ?? 0)) throw error;
    throw branchManagementFailure('ASTRAGIT_GIT_TAG_TARGET_INVALID', '标签目标不存在或不是提交，请重新选择。');
  }
}
export async function getProjectGitTagTarget(cwd: string, revision: string, signal?: AbortSignal) {
  const execution = projectGitExecution.getStore();
  return projectGitExecution.run({ ...execution, signal: signal ?? execution?.signal, timeoutMs: 30_000, env: { ...execution?.env, GIT_OPTIONAL_LOCKS: '0' } }, async () => {
    const target = await resolveTagCommit(cwd, revision);
    return { sha: target, subject: (await requireGitStdout(cwd, ['show', '-s', '--format=%s', target])).trimEnd() };
  });
}

async function readSnapshotTags(root: string, headSha: string | undefined) {
  const headTags = () => readGitStdout(root, ['tag', '--points-at', 'HEAD', '--sort=-creatordate']).then(splitLines);
  const output = await gitDiffReader(root, fileHistoryRuntime()).text([
    'for-each-ref', '--sort=-creatordate', '--format=%(refname)%09%(objectname)%09%(*objectname)%09%(*objecttype)', 'refs/tags/',
  ]).catch(() => null);
  if (output === null) {
    const tags = splitLines(await readGitStdout(root, ['tag', '--sort=-creatordate']));
    return { tags, headTags: await headTags() };
  }
  const tags: string[] = [], matching: string[] = [];
  let nested = false;
  for (const row of splitLines(output)) {
    const [ref, object, peeled, type] = row.split('\t');
    const name = ref!.slice('refs/tags/'.length);
    tags.push(name);
    if (headSha && (object === headSha || peeled === headSha)) matching.push(name);
    if (type === 'tag') nested = true;
  }
  // The format dereferences a single annotated tag. Let Git handle longer chains.
  return { tags, headTags: nested ? await headTags() : matching };
}

async function readSnapshotRefs(root: string, headSha: string | undefined) {
  const [{ context, refs, urls }, { tags, headTags }, reflogText] = await Promise.all([
    readSnapshotContext(root, fileHistoryRuntime(), headSha),
    readSnapshotTags(root, headSha),
    readGitStdout(root, ['reflog', '-n', '120', '--format=%gs']),
  ]);
  const parsedBranchTracking = parseProjectGitBranchTracking(refs, context.remotes);
  const target = !context.detached && Object.hasOwn(parsedBranchTracking.upstreamRefs, context.branch)
    ? parsedBranchTracking.upstreamRefs[context.branch] : undefined;
  const known = target?.startsWith('refs/remotes/') ? Object.hasOwn(parsedBranchTracking.remoteHeads, target.slice(13))
    : target?.startsWith('refs/heads/') && Object.hasOwn(parsedBranchTracking.localHeads, target.slice(11));
  const upstream = known ? parsedBranchTracking.upstreams[context.branch] || null
    : target ? await readGitStdout(root, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{upstream}']) || null : null;
  // Reuse Git's tracking counts only when the ref and the current HEAD agree.
  const tracking = upstream && !context.detached && parsedBranchTracking.upstreams[context.branch] === upstream &&
    parsedBranchTracking.localHeads[context.branch] === context.headSha ? parsedBranchTracking.divergences[context.branch] : undefined;
  const log = ['-c', 'core.quotePath=false', 'log', '--topo-order', '-n', '200', '--date=iso-strict', '--pretty=format:%H%x1f%h%x1f%s%x1f%an%x1f%aI%x1f%P'];
  const [recentText, divergence, outgoingText, recentRefs, remoteDetails] = await Promise.all([
    readGitStdout(root, [...log, '--branches', '--remotes', '--tags', ...(context.headSha ? [context.headSha] : [])]),
    upstream && !tracking ? readGitStdout(root, ['rev-list', '--left-right', '--count', `${upstream}...HEAD`]) : '',
    upstream && tracking?.ahead !== 0 ? readGitStdout(root, [...log, `${upstream}..HEAD`]) : '',
    readProjectGitRecentRefs(root, reflogText, context, tags),
    Promise.all(context.remotes.map(async name => {
      const endpoints = urls?.get(name);
      const [fetchUrl, push] = endpoints
        ? [endpoints.fetch.trim(), remotePushTarget(name, endpoints.push.join('\n') + '\n')] as const
        : await Promise.all([readGitStdout(root, ['remote', 'get-url', name]), readRemotePushTarget(root, name).catch(() => null)]);
      return { name, fetchUrl: redactGitOutput(fetchUrl), pushUrl: redactGitOutput(push?.urls[0] ?? ''), ...(push ? { pushUrls: push.urls.map(redactGitOutput), pushFingerprint: push.fingerprint } : {}) };
    })),
  ]);
  const [behindText = '0', aheadText = '0'] = divergence.split(/\s+/u);
  return {
    context, upstream, tags, headTags, parsedBranchTracking, recentText, outgoingText, recentRefs, remoteDetails,
    ahead: tracking?.ahead ?? (Number.parseInt(aheadText, 10) || 0),
    behind: tracking?.behind ?? (Number.parseInt(behindText, 10) || 0),
  };
}

/** 为项目 Git 工作台读取单仓完整快照；所有字段都来自当前本机仓库。 */
export async function getProjectGitRepositorySnapshot(cwd: string, options: { requireRoot?: boolean } = {}): Promise<ProjectGitRepositorySnapshot> {
  const location = await readRepositoryRevision(cwd, fileHistoryRuntime());
  const root = location?.root;
  if (options.requireRoot && (!root || root !== canonicalFilesystemPath(cwd))) {
    throw gitCoreError('ASTRAGIT_GIT_REPOSITORY_REQUIRED', `无法读取 Git 仓库 ${cwd}，请检查目录权限和仓库状态。`);
  }
  if (!root) throw gitCoreError('ASTRAGIT_GIT_REPOSITORY_REQUIRED', 'The selected directory is not a Git repository.');
  const index = readIndexEntries(root).catch(() => undefined);
  const [workspace, references, stashText, indexFingerprint, integrationState, submodules] = await Promise.all([
    readWorkspaceGitDiffsAtRoot(root, parseGitPorcelainStatus, fileHistoryRuntime()),
    readSnapshotRefs(root, location.revision),
    readGitStdout(root, ['stash', 'list', '--format=%gd%x1f%H%x1f%s%x1f%an%x1f%aI']),
    index.then(entries => entries === undefined ? undefined : indexFingerprintFor(entries)),
    readIntegrationState(root),
    readRegisteredSubmodules(root, index),
  ]);
  const { status, ...diffs } = workspace;
  const { context, upstream, tags, parsedBranchTracking, recentText, outgoingText, recentRefs, remoteDetails, ahead, behind } = references;
  return {
    indexFingerprint,
    branch: context.branch,
    detached: context.detached,
    headTags: references.headTags,
    headSha: context.headSha,
    upstream,
    integrationState,
    ...(integrationState === 'cherry_pick' || integrationState === 'revert' ? { integrationNoCommit: await readIntegrationNoCommit(context.topLevel) } : {}),
    rebaseEdit: integrationState === 'rebase' ? await readRebaseEditState(context.topLevel, context.headSha, args => runGit(context.topLevel, args)) : null,
    submodules,
    ahead,
    behind,
    clean: status.clean,
    fileStatuses: status.fileStatuses,
    conflictFiles: status.conflictFiles,
    localBranches: context.localBranches,
    checkedOutBranches: context.worktrees.flatMap((worktree) => (worktree.branch ? [worktree.branch] : [])),
    remoteDetails,
    branchUpstreams: parsedBranchTracking.upstreams,
    branchUpstreamRefs: parsedBranchTracking.upstreamRefs,
    branchRemoteUpstreams: parsedBranchTracking.remoteUpstreams,
    localBranchHeads: parsedBranchTracking.localHeads,
    remoteBranchHeads: parsedBranchTracking.remoteHeads,
    remoteDefaultBranches: parsedBranchTracking.remoteDefaultBranches,
    branchDivergences: parsedBranchTracking.divergences,
    remoteBranches: context.remoteBranches,
    remotes: context.remotes,
    tags,
    recentRefs,
    recentCommits: parseRecentCommits(recentText),
    outgoingCommits: parseRecentCommits(outgoingText),
    stashes: parseProjectGitStashes(stashText),
    ...diffs,
  };
}

/** Core reads accept a subdirectory, but a selected workbench repository must still be the exact root. */
async function readQueryLocation(cwd: string, options: { requireRoot?: boolean }, ref: string, signal?: AbortSignal) {
  const location = await readRepositoryRevision(cwd, fileHistoryRuntime(signal), ref);
  if (!location || (options.requireRoot && location.root !== await realpath(cwd))) throw gitCoreError('ASTRAGIT_GIT_REPOSITORY_REQUIRED', '仓库不可用。');
  return location;
}

/** 分页读取拓扑历史；分支引用先解析为提交，避免被解释为命令选项。 */
export async function getProjectGitHistory(cwd: string, offset = 0, ref?: string, options: { requireRoot?: boolean } = {}): Promise<{ commits: GitRecentCommit[]; hasMore: boolean }> {
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > 1_000_000) throw gitCoreError('ASTRAGIT_GIT_HISTORY_OFFSET_INVALID', '历史分页位置无效。');
  const { root, revision: head } = await readQueryLocation(cwd, options, 'HEAD');
  if (!head) {
    const context = await getGitRepositoryContext(root);
    if (!context.headSha && !context.localBranches.length && !context.remoteBranches.length) return { commits: [], hasMore: false };
  }
  // 工作区历史只包含分支、标签与当前 HEAD，贮藏的内部提交在贮藏页查看。
  const revisions = ref ? [await resolveCommit(root, ref)] : ['--branches', '--remotes', '--tags', ...(head ? [head] : [])];
  const output = await requireGitStdout(root, ['log', '--topo-order', `--skip=${offset}`, '-n', '201', '--date=iso-strict', '--pretty=format:%H%x1f%h%x1f%s%x1f%an%x1f%aI%x1f%P', ...revisions, '--']);
  const commits = parseRecentCommits(output);
  return { commits: commits.slice(0, 200), hasMore: commits.length > 200 };
}

function indexGitlinks(entries: string): Map<string, string> {
  const links = new Map<string, string>();
  for (const match of entries.matchAll(/(?:^|\0)160000 ([a-f0-9]+) ([0-3])\t([^\0]+)/gu)) {
    links.set(match[3]!, match[2] === '0' ? match[1]! : '');
  }
  return links;
}

async function readRegisteredSubmodules(cwd: string, index: Promise<string | undefined>): Promise<NonNullable<ProjectGitRepositorySnapshot['submodules']>> {
  if (!await lstat(join(cwd, '.gitmodules')).catch(() => null)) return [];
  const raw = await readGitStdout(cwd, ['config', '-z', '--file', '.gitmodules', '--get-regexp', '^submodule\\..*\\.path$']);
  const paths = raw
    .split('\0')
    .filter(Boolean)
    .map((record) => record.slice(record.indexOf('\n') + 1));
  if (!paths.length) return [];
  requireRepositoryPaths(cwd, paths);
  const entries = await index ?? await readIndexEntries(cwd);
  const gitlinks = indexGitlinks(entries);
  return mapWithConcurrency(paths.filter(path => gitlinks.has(path)), 8, async path => ({
    path,
    recordedSha: gitlinks.get(path),
    initialized: await lstat(join(cwd, path, '.git')).then(() => true, () => false),
  }));
}

async function readIntegrationState(cwd: string): Promise<'merge' | 'rebase' | 'cherry_pick' | 'revert' | 'am' | null> {
  const markers = [
    ['rebase-merge', 'rebase'],
    ['rebase-apply', 'rebase'],
    ['MERGE_HEAD', 'merge'],
    ['CHERRY_PICK_HEAD', 'cherry_pick'],
    ['REVERT_HEAD', 'revert'],
  ] as const;
  const names = [...markers.map(([marker]) => marker), 'sequencer/todo'];
  const output = await requireGitStdout(cwd, ['rev-parse', ...names.flatMap(name => ['--git-path', name])]);
  const paths = output.split(/\r?\n/u);
  // Newlines in a worktree path make the batch output ambiguous.
  const gitPath = async (index: number) => paths.length === names.length
    ? paths[index]!
    : requireGitStdout(cwd, ['rev-parse', '--git-path', names[index]!]);
  for (const [index, [marker, state]] of markers.entries()) {
    const path = await gitPath(index);
    if (
      await lstat(resolve(cwd, path)).then(
        () => true,
        () => false,
      )
    ) {
      if (marker === 'rebase-apply' && await lstat(join(resolve(cwd, path), 'applying')).then(() => true, () => false)) return 'am';
      return state;
    }
  }
  // A user may commit a resolved step manually. Git clears *_HEAD but keeps
  // the remaining sequencer, which still needs --continue/--abort/--skip.
  const todoPath = await gitPath(markers.length);
  try {
    const todo = await readFile(resolve(cwd, todoPath), 'utf8');
    const next = todo.split(/\r?\n/u).map(line => line.trim()).find(line => line && !line.startsWith('#'));
    if (/^pick\s+[a-f0-9]+(?:\s|$)/u.test(next ?? '')) return 'cherry_pick';
    if (/^revert\s+[a-f0-9]+(?:\s|$)/u.test(next ?? '')) return 'revert';
  } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  return null;
}

async function readIntegrationNoCommit(cwd: string): Promise<boolean> {
  const path = resolve(cwd, await requireGitStdout(cwd, ['rev-parse', '--git-path', 'sequencer/opts']));
  try { await lstat(path); } catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false; throw error; }
  try { return (await requireGitStdout(cwd, ['config', '--no-includes', '--file', path, '--type=bool', '--get', 'options.no-commit'])) === 'true'; }
  catch (error) { if ((error as { exitCode?: number }).exitCode === 1) return false; throw error; }
}

/** 执行项目 Git 工作台白名单动作；调用方不能传入任意子命令或任意工作目录。 */
export async function executeProjectGitAction(cwd: string, action: ProjectGitAction, signal?: AbortSignal, env?: NodeJS.ProcessEnv, onCommand?: (command: string) => Promise<void>): Promise<ProjectGitActionResult> {
  const actionEnvironment = { ...env, ...gitDirectoryEnvironment, ...(action.type === 'external_tool' && action.input.mode === 'diff' ? { GIT_OPTIONAL_LOCKS: '0' } : {}) };
  return projectGitExecution.run({ signal, env: actionEnvironment, onCommand }, () => executeProjectGitActionInternal(cwd, action));
}

/** 轻量检查外部工具是否修改了冲突索引或当前编辑的文件。 */
export async function getProjectGitConflictRevision(cwd: string, path?: string, signal?: AbortSignal): Promise<string> {
  return projectGitExecution.run({ signal, env: { ...gitDirectoryEnvironment, GIT_OPTIONAL_LOCKS: '0' } }, async () => {
    const root = await requireGitStdout(cwd, ['rev-parse', '--show-toplevel']);
    if (canonicalFilesystemPath(root) !== cwd) throw gitCoreError('ASTRAGIT_GIT_REPOSITORY_REQUIRED', '所选目录不是 Git 仓库根目录。');
    const [index, worktree] = await Promise.all([
      runGit(cwd, ['ls-files', '--unmerged', '-z']),
      path ? readConflictWorktreeRevision(cwd, path, signal) : '',
    ]);
    return createHash('sha256').update(JSON.stringify([index.stdout, worktree])).digest('hex');
  });
}

/** 冲突编辑直接使用当前项目仓库的 Git stage，不复用任务集成的来源/任务重映射。 */
export async function readProjectGitConflict(cwd: string, path: string, signal?: AbortSignal): Promise<ProjectGitConflictFile> {
  return projectGitExecution.run({ signal }, async () => {
    const context = await getGitRepositoryContext(cwd);
    if (!context.isRepository) throw gitCoreError('ASTRAGIT_GIT_REPOSITORY_REQUIRED', '所选目录不是可用的 Git 仓库。');
    return readProjectConflict(context.topLevel, path, { run: (args) => runGit(context.topLevel, args), signal, hasConflictMarkers: hasUnresolvedGitConflictMarkers });
  });
}

/** 只保存/暂存冲突结果，不继续合并、变基或创建提交。 */
export async function saveProjectGitConflict(cwd: string, input: SaveProjectGitConflictInput, signal?: AbortSignal, onCommand?: (command: string) => Promise<void>): Promise<ProjectGitConflictWriteResult> {
  return projectGitExecution.run({ signal, onCommand }, async () => {
    const context = await getGitRepositoryContext(cwd);
    if (!context.isRepository) throw gitCoreError('ASTRAGIT_GIT_REPOSITORY_REQUIRED', '所选目录不是可用的 Git 仓库。');
    return saveProjectConflict(context.topLevel, input, {
      signal, hasConflictMarkers: hasUnresolvedGitConflictMarkers,
      run: (args, index) => {
        const execution = projectGitExecution.getStore();
        return projectGitExecution.run({ ...execution, env: { ...execution?.env, ...(index ? { GIT_INDEX_FILE: index } : {}) } }, () => runGit(context.topLevel, args));
      },
    });
  });
}

/** 推送前只验证本地目标配置，不联系远端、不写入仓库。 */
export async function validateProjectGitPushTarget(cwd: string, remote: string, sourceBranch: string, targetBranch: string): Promise<void> {
  const context = await getGitRepositoryContext(cwd);
  requireKnownRemote(context, remote);
  await assertNamedBranchExists(context.topLevel, sourceBranch);
  await assertGitBranchFormat(context.topLevel, targetBranch, 'push target branch');
}

async function executeProjectGitActionInternal(cwd: string, action: ProjectGitAction): Promise<ProjectGitActionResult> {
  const context = await getGitRepositoryContext(cwd).catch(error => { throw Object.assign(error as object, { operationStage: 'preflight', operationStatus: 'failed_before_write' }); });
  if (!context.isRepository) throw gitCoreError('ASTRAGIT_GIT_REPOSITORY_REQUIRED', 'The selected directory is not a Git repository.');
  if ('expectedSwitchFingerprint' in action && action.expectedSwitchFingerprint !== undefined && context.topLevel !== canonicalFilesystemPath(cwd)) {
    throw branchManagementFailure('ASTRAGIT_GIT_SWITCH_CHANGED', '仓库根目录已变化，请刷新项目后重新预检。');
  }
  const repositoryPath = context.topLevel;
  let args: string[];
  let skippedStep: GitWritePreview | undefined;
  switch (action.type) {
    case 'interactive_rebase': {
      const preview = await getProjectGitInteractiveRebasePreview(repositoryPath, action.baseSha, action.ontoSha);
      const execution = projectGitExecution.getStore();
      const output = await executeInteractiveRebase(repositoryPath, preview, action, interactiveGitRun(repositoryPath), (args, env) => projectGitExecution.run({ ...execution, env: { ...execution?.env, ...env }, timeoutMs: 30 * 60_000 }, () => runGitPreservingConflict(repositoryPath, args)));
      return finishProjectGitAction(repositoryPath, action.type, output);
    }
    case 'amend_rebase_step': {
      const edit = await readRebaseEditState(repositoryPath, context.headSha, interactiveGitRun(repositoryPath));
      if (!edit) throw branchManagementFailure('ASTRAGIT_GIT_REBASE_EDIT_REQUIRED', '当前不是原生 edit 暂停步骤，不能修订此整合提交。');
      if (edit.fingerprint !== action.expectedStepFingerprint || context.headSha !== action.expectedHeadSha || !action.expectedIndexFingerprint || action.expectedIndexFingerprint !== await readProjectGitIndexFingerprint(repositoryPath)) throw branchManagementFailure('ASTRAGIT_GIT_REBASE_EDIT_CHANGED', '当前变基步骤、HEAD 或暂存内容已变化，请重新打开修订窗口。');
      if ((await getGitStatus(repositoryPath)).conflictFiles.length) throw branchManagementFailure('ASTRAGIT_GIT_CONFLICTS_REMAIN', '请先解决并暂存所有冲突。');
      if (typeof action.message !== 'string' || action.message.includes('\0') || Buffer.byteLength(action.message) > 128 * 1024) throw branchManagementFailure('ASTRAGIT_GIT_REBASE_MESSAGE_INVALID', '提交说明无效或超过 128 KiB。');
      return finishProjectGitAction(repositoryPath, action.type, await runGit(repositoryPath, ['commit', '--amend', '--allow-empty', '--allow-empty-message', '--cleanup=verbatim', '-F', '-'], action.message));
    }
    case 'stage_ignored': {
      let paths: string[];
      try { paths = await requireIgnoredSelection(repositoryPath, action.paths, (args, input) => runGit(repositoryPath, args, input)); }
      catch (error) { throw Object.assign(error as object, { operationStatus: 'failed_before_write', operationStage: 'preflight' }); }
      const review = parseGitLargeFileReview(action.largeFileReview);
      validateGitStageReview(await getProjectGitStagePreview(repositoryPath, { paths, forceIgnored: true, thresholdBytes: review?.thresholdBytes }), review);
      return finishProjectGitAction(repositoryPath, action.type, await runGit(repositoryPath, ['--literal-pathspecs', 'add', '--force', '--pathspec-from-file=-', '--pathspec-file-nul'], paths.join('\0') + '\0'));
    }
    case 'stop_tracking': {
      const current = await readStopTracking(repositoryPath, { headSha: context.headSha, branch: context.branch, detached: context.detached }, action.paths, args => runGit(repositoryPath, args));
      if (!action.expectedFingerprint || action.expectedFingerprint !== current.preview.fingerprint) throw branchManagementFailure('ASTRAGIT_GIT_STOP_TRACKING_CHANGED', '分支、所选目录范围或暂存版本已变化，本次未停止跟踪，请重新载入并确认。');
      const beforeWrite = await getGitRepositoryContext(repositoryPath);
      if (beforeWrite.headSha !== context.headSha || beforeWrite.branch !== context.branch || beforeWrite.detached !== context.detached) throw branchManagementFailure('ASTRAGIT_GIT_STOP_TRACKING_CHANGED', '分支已变化，本次未停止跟踪，请重新载入并确认。');
      const output = await runGit(repositoryPath, ['--literal-pathspecs', 'rm', '--cached', ...(action.force ? ['--force'] : []), '--pathspec-from-file=-', '--pathspec-file-nul'], current.paths.join('\0') + '\0');
      return finishProjectGitAction(repositoryPath, action.type, output);
    }
    case 'ignore': {
      const execution = projectGitExecution.getStore();
      const result = await appendGitIgnore(repositoryPath, action, args => runGit(repositoryPath, args), { ...process.env, ...execution?.env }, async path => { await execution?.onCommand?.(`[AstraGit] append ignore rules to ${JSON.stringify(path)}`); }, execution?.signal);
      return finishProjectGitAction(repositoryPath, action.type, result);
    }
    case 'reset_revision': {
      const target = requireGitObjectId(action.targetSha, 'reset target');
      const preview = await getProjectGitResetPreview(repositoryPath, target, action.mode);
      if (!action.expectedFingerprint || action.expectedFingerprint !== preview.fingerprint) throw branchManagementFailure('ASTRAGIT_GIT_RESET_PREVIEW_CHANGED', '分支、暂存区或工作区内容已变化，未执行重置。请重新载入并确认预览。');
      if (action.mode === 'soft' && (preview.conflictFileCount || preview.integrationState === 'merge')) throw branchManagementFailure('ASTRAGIT_GIT_RESET_SOFT_UNMERGED', '当前有合并或未解决的冲突，Git 不允许 soft 重置。请选择其他方式，或先处理当前整合。');
      if (action.mode === 'hard' && preview.nestedRepositoryCount && action.discardNestedRepositories !== true) throw branchManagementFailure('ASTRAGIT_GIT_RESET_NESTED_CONFIRMATION_REQUIRED', '重置范围包含其他 Git 仓库，请先核对并明确确认影响。');
      const result = await finishProjectGitAction(repositoryPath, action.type, await runGit(repositoryPath, ['reset', `--${action.mode}`, '--no-recurse-submodules', target, '--']));
      if (result.headSha !== target || result.branch !== preview.branch) throw Object.assign(gitCoreError('ASTRAGIT_GIT_RESET_OUTCOME_UNKNOWN', 'Git 已执行重置，但当前提交与确认目标不同，请刷新并核对结果。'), { operationStatus: 'unknown_after_write', operationStage: 'refresh' });
      return result;
    }
    case 'skip_integration': {
      const preview = await getProjectGitSkipPreview(repositoryPath, action.kind);
      if (!action.expectedFingerprint || action.expectedFingerprint !== preview.fingerprint) throw branchManagementFailure('ASTRAGIT_GIT_INTEGRATION_PREVIEW_CHANGED', '当前步骤、暂存区或文件内容已变化，未执行跳过。请重新载入并确认。');
      if (preview.nestedRepositoryCount && action.discardNestedRepositories !== true) throw branchManagementFailure('ASTRAGIT_GIT_RESET_NESTED_CONFIRMATION_REQUIRED', '当前步骤会影响其他 Git 仓库，请先明确确认。');
      if (action.kind === 'rebase') return runInteractiveRebaseControl(repositoryPath, 'skip', action.type, preview);
      skippedStep = preview;
      args = ['-c', 'core.editor=true', '-c', 'submodule.recurse=false', action.kind === 'cherry_pick' ? 'cherry-pick' : action.kind, '--skip'];
      break;
    }
    case 'set_identity_field':
    case 'configure_remote':
      return finishProjectGitAction(repositoryPath, action.type, await executeRepositorySettings(args => runGit(repositoryPath, args), redactGitOutput, action));
    case 'amend_commit': {
      const refuse = (code: string, message: string) => Object.assign(gitCoreError(code, message), { operationStatus: 'failed_before_write' });
      if (!context.headSha) throw refuse('ASTRAGIT_GIT_AMEND_HEAD_REQUIRED', '仓库还没有提交，无法修订上次提交。');
      if (action.expectedHeadSha !== context.headSha || action.expectedBranch !== context.branch || !/^[a-f0-9]{64}$/u.test(action.expectedIndexFingerprint) || action.expectedIndexFingerprint !== await readProjectGitIndexFingerprint(repositoryPath)) {
        throw refuse('ASTRAGIT_GIT_AMEND_STALE', '当前分支、上次提交或暂存内容已变化，请重新打开修订窗口核对。');
      }
      if (await readIntegrationState(repositoryPath)) throw refuse('ASTRAGIT_GIT_INTEGRATION_ACTIVE', '提交整合期间不能修订上次提交，请先完成或终止当前整合。');
      if ((await getGitStatus(repositoryPath)).conflictFiles.length) throw refuse('ASTRAGIT_GIT_CONFLICTS_REMAIN', '请先解决并暂存所有冲突。');
      if (typeof action.message !== 'string' || !action.message.trim() || action.message.includes('\0') || Buffer.byteLength(action.message) > 128 * 1024) throw refuse('ASTRAGIT_GIT_AMEND_MESSAGE_INVALID', '提交说明不能为空、包含无效字节或超过 128 KiB。');
      return finishProjectGitAction(repositoryPath, action.type, await runGit(repositoryPath, ['commit', '--amend', ...gitCommitOptionArgs(action.options), '--cleanup=verbatim', '-F', '-'], action.message));
    }
    case 'subtree': {
      const [path] = requireRepositoryPaths(repositoryPath, [action.path]);
      if (!path || relative(repositoryPath, resolve(repositoryPath, path)) === '') throw gitCoreError('ASTRAGIT_GIT_SUBTREE_INVALID', '子树必须使用仓库内的子目录。');
      const remote = requireKnownRemote(context, action.remote);
      const branch = await assertGitBranchFormat(repositoryPath, action.branch, 'subtree branch');
      if (action.operation !== 'push' && !(await getGitStatus(repositoryPath)).clean) throw gitCoreError('ASTRAGIT_GIT_DIRTY', '添加或拉取子树前，请先提交或贮藏本地修改。');
      if (action.operation !== 'add') {
        const history = await requireGitStdout(repositoryPath, ['log', '--all', '--format=%b', '--grep=git-subtree-dir:']);
        if (![...history.matchAll(/^git-subtree-dir:\s*(.+)$/gm)].some((match) => match[1]!.trim() === path)) throw gitCoreError('ASTRAGIT_GIT_SUBTREE_INVALID', '该目录没有子树记录，请先确认子树路径。');
      }
      args = ['subtree', action.operation, `--prefix=${path}`, ...(action.operation === 'push' ? [] : ['--squash']), remote, branch];
      break;
    }
    case 'external_tool':
    case 'configure_external_tool':
      return runExternalTool(repositoryPath, action);
    case 'manage_lfs': {
      const execution = projectGitExecution.getStore();
      const output = await lfsRead(() => executeGitLfs(repositoryPath, action.change, action.expectedFingerprint, args => projectGitExecution.run({ ...execution, timeoutMs: 30 * 60_000 }, () => runGit(repositoryPath, args)), { ...fileHistoryRuntime(), redact: redactGitOutput, onWrite: async path => { await execution?.onCommand?.(`[AstraGit] remove reviewed LFS rule in ${JSON.stringify(path)}`); } }));
      return { ...await finishProjectGitAction(repositoryPath, action.type, output), outcome: 'completed' };
    }
    case 'manage_flow': {
      const execution = projectGitExecution.getStore();
      const output = await executeGitFlow(repositoryPath, action.change, action.expectedFingerprint, (args, input) => projectGitExecution.run({ ...execution, timeoutMs: 30 * 60_000 }, () => runGit(repositoryPath, args, input)), { ...fileHistoryRuntime(), redact: redactGitOutput });
      return { ...await finishProjectGitAction(repositoryPath, action.type, output), flow: output.flow };
    }
    case 'manage_submodule': {
      const output = await runSubmoduleChange(repositoryPath, action.change, action.expectedFingerprint);
      // Submodule commands do not create parent conflicts. Preserve existing
      // conflict facts without reporting them as a new failure of this action.
      return { ...await finishProjectGitAction(repositoryPath, action.type, output), outcome: 'completed' };
    }
    case 'submodule_update': {
      const change: GitSubmoduleChange = { operation: 'update', path: action.path, strategy: 'checkout' };
      const preview = await getProjectGitSubmodulePreview(repositoryPath, change);
      return { ...await finishProjectGitAction(repositoryPath, action.type, await runSubmoduleChange(repositoryPath, change, preview.fingerprint)), outcome: 'completed' };
    }
    case 'continue_integration':
    case 'abort_integration': {
      if ((await readIntegrationState(repositoryPath)) !== action.kind) throw gitCoreError('ASTRAGIT_GIT_INTEGRATION_CHANGED', '提交整合状态已变化，请刷新后重试。');
      if (action.type === 'continue_integration' && (action.kind === 'cherry_pick' || action.kind === 'revert') && await readIntegrationNoCommit(repositoryPath)) {
        const status = await getGitStatus(repositoryPath);
        if (!status.conflictFiles.length && status.fileStatuses.some(file => file.indexStatus !== ' ' && file.indexStatus !== '?')) throw gitCommitReplayFailure('MANUAL_COMMIT_REQUIRED', '本次序列不自动提交。请先提交已解决并暂存的内容，再继续剩余提交。');
      }
      if (action.kind === 'rebase') return runInteractiveRebaseControl(repositoryPath, action.type === 'abort_integration' ? 'abort' : 'continue', action.type);
      const command = action.kind === 'cherry_pick' ? 'cherry-pick' : action.kind;
      args = action.type === 'abort_integration' ? [command, '--abort'] : ['-c', 'core.editor=true', command, '--continue'];
      break;
    }
    case 'fetch': {
      const remote = requireKnownRemote(context, action.remote);
      args = ['fetch', '--prune', remote];
      break;
    }
    case 'discard': {
      const paths = requireRepositoryPaths(repositoryPath, action.paths);
      if (action.useCurrentConflictVersion) {
        const execution = projectGitExecution.getStore();
        const output = await discardProjectConflicts(repositoryPath, paths, (command, index, input) =>
          projectGitExecution.run({ ...execution, env: { ...execution?.env, ...(index ? { GIT_INDEX_FILE: index } : {}) } }, () => runGit(repositoryPath, command, input)));
        return { ...await finishProjectGitAction(repositoryPath, action.type, output), outcome: 'completed' };
      }
      const status = await getGitStatus(repositoryPath);
      if (paths.some(path => status.conflictFiles.includes(path) || !status.fileStatuses.some(file => file.path === path && file.indexStatus !== '?')))
        throw gitCoreError('ASTRAGIT_GIT_DISCARD_INVALID', '只能丢弃所选已跟踪文件的未暂存修改。');
      const output = await runGit(repositoryPath, ['--literal-pathspecs', 'restore', '--worktree', '--', ...paths]);
      return { ...await finishProjectGitAction(repositoryPath, action.type, output), outcome: 'completed' };
    }
    case 'delete_untracked': {
      const output = await deleteUntrackedFiles(repositoryPath, action.paths);
      return { ...await finishProjectGitAction(repositoryPath, action.type, output), outcome: 'completed' };
    }
    case 'rename_branch': {
      const branch = await assertNamedBranchExists(repositoryPath, action.branchName, 'branch');
      const name = await assertGitBranchFormat(repositoryPath, action.newName, 'new branch');
      args = ['branch', '-m', branch, name];
      break;
    }
    case 'delete_remote_tag': {
      if (typeof action.remote !== 'string' || !action.remote || action.remote.trim() !== action.remote) throw branchManagementFailure('ASTRAGIT_GIT_TAG_QUERY_INVALID', '请选择明确的远程仓库。');
      const remote = requireKnownRemote(context, action.remote);
      const result = await deleteGitRemoteTag({ ...action, remote }, interactiveGitRun(repositoryPath), tagRuntime(repositoryPath, context));
      return finishProjectGitAction(repositoryPath, action.type, result);
    }
    case 'create_tag':
    case 'push_tag':
    case 'delete_tag': {
      const name = action.tagName;
      if (typeof name !== 'string' || !name || name.length > 4096 || name.includes('\0')) throw branchManagementFailure('ASTRAGIT_GIT_TAG_INVALID', '标签名称无效。');
      await assertGitTagRef(name, interactiveGitRun(repositoryPath));
      if (action.type === 'push_tag') {
        const remote = requireKnownRemote(context, action.remote);
        const tag = (await localGitTags(interactiveGitRun(repositoryPath))).get(name);
        if (!tag) throw branchManagementFailure('ASTRAGIT_GIT_TAG_NOT_FOUND', '本地标签已不存在，请刷新后重新选择。');
        if (action.expectedTagObjectSha !== undefined && action.expectedTagObjectSha !== tag.objectSha) throw branchManagementFailure('ASTRAGIT_GIT_TAG_LOCAL_CHANGED', '本地标签对象已变化，本次未推送，请刷新后核对。');
        if (action.expectedRemotePushFingerprint !== undefined && action.expectedRemotePushFingerprint !== (await readRemotePushTarget(repositoryPath, remote)).fingerprint) throw branchManagementFailure('ASTRAGIT_GIT_TAG_REMOTE_CHANGED', '远程推送地址已变化，本次未推送，请重新核对。');
        const execution = projectGitExecution.getStore();
        const env = gitCommandConfig({ ...process.env, ...execution?.env }, [[`remote.${remote}.mirror`, 'false']]);
        return finishProjectGitAction(repositoryPath, action.type, await interactiveGitRun(repositoryPath)(['push', '--no-follow-tags', '--', remote, `${tag.objectSha}:refs/tags/${name}`], undefined, env));
      } else if (action.type === 'delete_tag') {
        if (action.expectedTagObjectSha === undefined) args = ['tag', '-d', '--', name];
        else {
          const tag = (await localGitTags(interactiveGitRun(repositoryPath))).get(name);
          if (!tag || tag.objectSha !== action.expectedTagObjectSha) throw branchManagementFailure('ASTRAGIT_GIT_TAG_LOCAL_CHANGED', '本地标签对象已变化，本次未删除，请刷新后核对。');
          args = ['update-ref', '--no-deref', '-d', `refs/tags/${name}`, requireGitObjectId(action.expectedTagObjectSha, 'tag object')];
        }
      }
      else {
        if (name.startsWith('-')) throw branchManagementFailure('ASTRAGIT_GIT_TAG_INVALID', '创建标签时名称不能以短横线开头。');
        if ((action.annotated !== undefined && typeof action.annotated !== 'boolean') || (action.message !== undefined && typeof action.message !== 'string')) throw branchManagementFailure('ASTRAGIT_GIT_TAG_OPTIONS_INVALID', '标签类型或说明无效。');
        if ((await localGitTags(interactiveGitRun(repositoryPath))).has(name)) throw branchManagementFailure('ASTRAGIT_GIT_TAG_EXISTS', '该标签已存在，请选择其他名称；现有标签未替换。');
        const revision = action.revision;
        if (typeof revision !== 'string' || !revision || revision.length > 4096 || revision.includes('\0')) throw branchManagementFailure('ASTRAGIT_GIT_TAG_QUERY_INVALID', '请选择有效的标签目标版本。');
        const sha = await resolveTagCommit(repositoryPath, revision);
        if (action.expectedTargetSha !== undefined && action.expectedTargetSha !== sha) throw branchManagementFailure('ASTRAGIT_GIT_TAG_TARGET_CHANGED', '目标提交已变化，本次未创建标签，请重新读取目标。');
        if (action.annotated === false) {
          if (action.message?.trim()) throw branchManagementFailure('ASTRAGIT_GIT_TAG_OPTIONS_INVALID', '轻量标签不包含附注，请切换为附注标签或清除说明。');
          args = ['tag', '--no-sign', '--', name, sha];
        } else {
          const message = action.message?.trim() ? action.message : name;
          if (message.includes('\0') || Buffer.byteLength(message) > 128 * 1024) throw branchManagementFailure('ASTRAGIT_GIT_TAG_OPTIONS_INVALID', '标签说明包含无效内容或超过 128 KiB。');
          return finishProjectGitAction(repositoryPath, action.type, await runGit(repositoryPath, ['tag', '-a', '--cleanup=verbatim', '-F', '-', '--', name, sha], message));
        }
      }
      break;
    }
    case 'stage': {
      const paths = requireRepositoryPaths(repositoryPath, action.paths); const review = parseGitLargeFileReview(action.largeFileReview);
      validateGitStageReview(await getProjectGitStagePreview(repositoryPath, { paths, thresholdBytes: review?.thresholdBytes }), review);
      return finishProjectGitAction(repositoryPath, action.type, await runGit(repositoryPath, ['--literal-pathspecs', 'add', '-A', '--pathspec-from-file=-', '--pathspec-file-nul'], paths.join('\0') + '\0'));
    }
    case 'unstage': {
      const paths = requireRepositoryPaths(repositoryPath, action.paths);
      if (!context.headSha) {
        args = ['--literal-pathspecs', 'rm', '--cached', '--', ...paths];
        break;
      }
      // A rename is one checkbox, but restoring it requires both index paths.
      const status = await runGit(repositoryPath, ['status', '--porcelain=v1', '-z', '--untracked-files=no']);
      const files = parseGitPorcelainEntries(status.stdout);
      const selected = new Set(paths);
      for (const file of files) {
        if (file.indexStatus !== 'R' || !file.originalPath || !selected.has(file.path)) continue;
        const oldDirectory = file.originalPath + '/';
        if (files.some(other => other.path.startsWith(oldDirectory) && other.indexStatus !== ' ' && !selected.has(other.path))) {
          throw gitCoreError('ASTRAGIT_GIT_PATH_INVALID', '重命名的原路径下还有其他已暂存文件，请同时选择这些文件后再取消暂存。');
        }
        paths.push(file.originalPath);
      }
      args = ['--literal-pathspecs', 'restore', '--staged', '--', ...new Set(paths)];
      break;
    }
    case 'import_mailbox': {
      const prepared = await patchRead(() => mailboxPreview(repositoryPath, action.mailbox, undefined, action.expectedFingerprint));
      return finishProjectGitAction(repositoryPath, action.type, await runGitPreservingConflict(repositoryPath, prepared.args, undefined, prepared.bytes));
    }
    case 'import_patch': {
      const prepared = await patchRead(() => preparePatchImport(repositoryPath, action.patch, action.expectedFingerprint, fileHistoryRuntime()));
      return finishProjectGitAction(repositoryPath, action.type, await runGit(repositoryPath, prepared.args, prepared.bytes));
    }
    case 'apply_line_changes': {
      const input = parseGitLineChange(action.input);
      if (input.operation === 'stage') { const review = parseGitLargeFileReview(action.largeFileReview); validateGitStageReview(await getProjectGitStagePreview(repositoryPath, { paths: [input.path], thresholdBytes: review?.thresholdBytes }), review); }
      const prepared = await lineRead(() => prepareGitLineChanges(repositoryPath, input, fileHistoryRuntime()));
      return finishProjectGitAction(repositoryPath, action.type, await runGit(repositoryPath, prepared.args, prepared.bytes));
    }
    case 'apply_patch': {
      // 补丁末尾换行和上下文空白属于补丁内容，不能裁剪，否则 git apply 会判定补丁损坏。
      const patch = action.patch;
      if (!patch.trim() || patch.length > 2 * 1024 * 1024 || patch.includes('\0') || (!patch.includes('\ndiff --git ') && !patch.startsWith('diff --git '))) {
        throw gitCoreError('ASTRAGIT_GIT_PATCH_INVALID', 'Git hunk patch is invalid or exceeds the size limit.');
      }
      if (action.target === 'worktree' && !action.reverse) throw gitCoreError('ASTRAGIT_GIT_PATCH_TARGET_INVALID', 'Working-tree patches may only discard an existing hunk.');
      args = ['apply', ...(action.target === 'worktree' ? [] : ['--cached']), ...(action.reverse ? ['--reverse'] : []), '--whitespace=nowarn', '-'];
      return finishProjectGitAction(repositoryPath, action.type, await runGit(repositoryPath, args, patch));
    }
    case 'commit': {
      const message = requireSafeGitText(action.message, 'commit message');
      if (action.requireMerge && await readIntegrationState(repositoryPath) !== 'merge') throw gitCoreError('ASTRAGIT_GIT_INTEGRATION_CHANGED', '待提交的合并已变化，请刷新仓库。');
      if ((action.expectedHeadSha !== undefined && action.expectedHeadSha !== context.headSha) || (action.expectedBranch !== undefined && action.expectedBranch !== context.branch)) {
        throw gitCoreError('ASTRAGIT_GIT_SELECTION_CHANGED', '当前分支或提交已变化，请刷新更改后重新确认提交范围。');
      }
      if (action.paths !== undefined) {
        // 源码侧勾选代表本次提交范围，不改变未勾选文件的暂存状态。
        if (await readIntegrationState(repositoryPath)) throw gitCoreError('ASTRAGIT_GIT_INTEGRATION_ACTIVE', '提交整合期间请在 Git 工作区解决冲突并继续操作。');
        const status = await getGitStatus(repositoryPath);
        if (status.conflictFiles.length) throw gitCoreError('ASTRAGIT_GIT_CONFLICTS_REMAIN', '请先解决仓库中的冲突。');
        const selected = [...new Set(requireRepositoryPaths(repositoryPath, action.paths))];
        const files = selected.map((path) => status.fileStatuses.find((file) => file.path === path));
        if (files.some((file) => !file || file.path.endsWith('/'))) throw gitCoreError('ASTRAGIT_GIT_SELECTION_CHANGED', '所选文件已变化或包含嵌套仓库，请刷新更改后重新选择。');
        const paths = [...selected];
        for (const file of files) {
          if (file?.category !== 'renamed' || !file.originalPath || selected.includes(file.originalPath)) continue;
          const entry = await lstat(resolve(repositoryPath, file.originalPath)).catch((error: NodeJS.ErrnoException) => {
            if (error.code === 'ENOENT') return null;
            throw error;
          });
          if (entry && action.selectionMode !== 'staged') throw gitCoreError('ASTRAGIT_GIT_SELECTION_CHANGED', '重命名来源又出现文件，请同时选择该文件或先处理其更改。');
          paths.push(file.originalPath);
        }
        const execution = projectGitExecution.getStore();
        const output = await commitSelectedPaths(repositoryPath, {
          paths, selected, mode: action.selectionMode ?? 'worktree', message, options: action.options, headSha: context.headSha, expectedFingerprint: action.expectedFingerprint,
        }, (command, options) => projectGitExecution.run({ ...execution, env: { ...execution?.env, ...(options?.index ? { GIT_INDEX_FILE: options.index } : {}) } }, () => runGit(repositoryPath, command, options?.input)));
        return finishProjectGitAction(repositoryPath, action.type, output);
      } else args = ['commit', ...gitCommitOptionArgs(action.options), '-m', message];
      break;
    }
    case 'push': {
      if ((action.expectedHeadSha !== undefined && action.expectedHeadSha !== context.headSha) || (action.expectedBranch !== undefined && action.expectedBranch !== context.branch)) throw gitCoreError('ASTRAGIT_GIT_SELECTION_CHANGED', '推送前仓库分支或提交已变化，请刷新后重新确认推送。');
      if (!action.sourceBranch) requireNamedCurrentBranch(context);
      const sourceBranch = await assertNamedBranchExists(repositoryPath, action.sourceBranch || context.branch);
      const trackingRemote = await readGitStdout(repositoryPath, ['config', '--get', `branch.${sourceBranch}.remote`]);
      const trackingRef = await readGitStdout(repositoryPath, ['config', '--get', `branch.${sourceBranch}.merge`]);
      const remote = requireKnownRemote(context, action.remote || (trackingRemote === '.' ? undefined : trackingRemote));
      const trackingBranch = (!action.remote || action.remote === trackingRemote) && trackingRef.startsWith('refs/heads/') ? trackingRef.slice(11) : '';
      const targetBranch = await assertGitBranchFormat(repositoryPath, action.targetBranch?.trim() || trackingBranch || sourceBranch, 'push target branch');
      args = [
        'push',
        ...((action.setUpstream ?? !trackingRef) ? ['--set-upstream'] : []),
        ...(action.forceWithLease ? [`--force-with-lease=refs/heads/${targetBranch}:${await readGitStdout(repositoryPath, ['rev-parse', '--verify', `refs/remotes/${remote}/${targetBranch}`])}`] : []),
        ...(action.pushAllTags ? ['--tags'] : action.pushTags ? ['--follow-tags'] : []),
        remote,
        `refs/heads/${sourceBranch}:refs/heads/${targetBranch}`,
      ];
      break;
    }
    case 'pull': {
      requireNamedCurrentBranch(context);
      const trackingRemote = await readGitStdout(repositoryPath, ['config', '--get', `branch.${context.branch}.remote`]);
      const trackingRef = await readGitStdout(repositoryPath, ['config', '--get', `branch.${context.branch}.merge`]);
      const remote = requireKnownRemote(context, action.remote || (trackingRemote === '.' ? undefined : trackingRemote));
      const trackingBranch = (!action.remote || action.remote === trackingRemote) && trackingRef.startsWith('refs/heads/') ? trackingRef.slice(11) : '';
      const targetBranch = await assertGitBranchFormat(repositoryPath, action.targetBranch?.trim() || trackingBranch || context.branch, 'pull branch');
      args = [
        'pull',
        action.strategy === 'rebase' ? '--rebase' : '--no-rebase',
        ...(action.strategy === 'merge' ? [action.commitMerge === false ? '--no-commit' : '--commit', '--no-edit', action.includeMergeLog ? '--log' : '--no-log', action.noFastForward ? '--no-ff' : '--ff'] : []),
        remote,
        targetBranch,
      ];
      break;
    }
    case 'update':
      return finishProjectGitAction(repositoryPath, action.type, await executeProjectGitUpdate(repositoryPath, action.strategy, action.smart === true));
    case 'checkout':
      args = ['switch', await assertGitBranchFormat(repositoryPath, action.branchName, 'branch')];
      break;
    case 'checkout_revision':
      args = ['switch', '--detach', await resolveCommit(repositoryPath, action.revision)];
      break;
    case 'create_branch': {
      const branchName = await assertGitBranchFormat(repositoryPath, action.branchName, 'branch');
      if (action.expectedSwitchFingerprint !== undefined) {
        // The guarded path appends the exact source only after rereading and
        // validating it under the write gate, before running any stash.
        args = ['switch', '-c', branchName];
        break;
      }
      if (await readCommitIfPresent(repositoryPath, `refs/heads/${branchName}`)) throw Object.assign(gitCoreError('ASTRAGIT_GIT_BRANCH_EXISTS', `本地分支“${branchName}”已存在。请使用不同名称，或在分支列表中切换到已有分支。`), { operationStage: 'preflight', operationStatus: 'failed_before_write' });
      const requestedBase = action.baseRef?.trim() || '';
      const baseRef = requestedBase ? (action.trackRemote ? await assertGitBranchFormat(repositoryPath, requestedBase, 'base branch') : await resolveCommit(repositoryPath, requestedBase)) : null;
      if (action.trackRemote && baseRef) await resolveCommit(repositoryPath, baseRef);
      args = ['switch', '-c', branchName, ...(action.trackRemote ? ['--track'] : []), ...(baseRef ? [baseRef] : [])];
      break;
    }
    case 'delete_branch': {
      if (action.force !== undefined && typeof action.force !== 'boolean') throw branchManagementFailure('ASTRAGIT_ACTION_INVALID', '强制删除选项无效。');
      const branch = await assertNamedBranchExists(repositoryPath, action.branchName).catch(error => { throw Object.assign(error, { operationStage: 'preflight', operationStatus: 'failed_before_write' }); });
      if (context.worktrees.some(worktree => worktree.branch === branch)) throw branchManagementFailure('ASTRAGIT_GIT_BRANCH_IN_USE', '分支正在工作区中使用，请先到该工作区切换分支，再删除。');
      const targetHead = await resolveCommit(repositoryPath, localBranchRef(branch));
      if ((action.force && !action.expectedTargetHeadSha) || (action.expectedTargetHeadSha !== undefined && action.expectedTargetHeadSha !== targetHead)) throw branchManagementFailure('ASTRAGIT_GIT_BRANCH_REVIEW_CHANGED', '分支提交已变化或尚未确认，请重新打开删除窗口核对。');
      args = ['branch', action.force ? '-D' : '-d', '--', branch];
      break;
    }
    case 'set_upstream': {
      const branch = await assertNamedBranchExists(repositoryPath, action.branchName).catch(error => { throw Object.assign(error, { operationStage: 'preflight', operationStatus: 'failed_before_write' }); });
      const currentHead = await resolveCommit(repositoryPath, localBranchRef(branch));
      const tracking = await requireGitStdout(repositoryPath, ['for-each-ref', '--format=%(refname)%09%(upstream)', localBranchRef(branch)]);
      const currentUpstream = tracking.split('\n').find(line => line.startsWith(`${localBranchRef(branch)}\t`))?.split('\t')[1] || null;
      if (action.expectedTargetHeadSha !== currentHead || action.expectedUpstreamRef !== currentUpstream) throw branchManagementFailure('ASTRAGIT_GIT_BRANCH_REVIEW_CHANGED', '分支或跟踪关系已变化，请重新打开跟踪设置核对。');
      if (action.upstreamRef === localBranchRef(branch)) throw branchManagementFailure('ASTRAGIT_GIT_UPSTREAM_SELF', '分支不能跟踪自身，请选择另一个上游。');
      if (action.upstreamRef !== null) {
        const ref = requireSafeGitRef(action.upstreamRef, 'upstream');
        if (!ref.startsWith('refs/heads/') && !ref.startsWith('refs/remotes/')) throw branchManagementFailure('ASTRAGIT_GIT_UPSTREAM_INVALID', '上游必须是已存在的本地或远程跟踪分支。');
        await requireGitStdout(repositoryPath, ['check-ref-format', ref]);
        await resolveCommit(repositoryPath, ref);
      } else if (!currentUpstream && !await readGitStdout(repositoryPath, ['config', '--get-all', `branch.${branch}.merge`])) return finishProjectGitAction(repositoryPath, action.type, { stdout: '', stderr: '' });
      args = ['branch', ...(action.upstreamRef === null ? ['--unset-upstream'] : [`--set-upstream-to=${action.upstreamRef}`]), '--', branch];
      break;
    }
    case 'delete_remote_branch': {
      const remote = requireKnownRemote(context, action.remote);
      const branch = await assertGitBranchFormat(repositoryPath, action.branchName, 'remote branch');
      const trackingRef = `${remote}/${branch}`;
      if (!context.remoteBranches.includes(trackingRef) || !action.expectedTargetHeadSha || await resolveCommit(repositoryPath, `refs/remotes/${trackingRef}`) !== action.expectedTargetHeadSha) throw branchManagementFailure('ASTRAGIT_GIT_REMOTE_BRANCH_CHANGED', '远程跟踪分支已变化，请重新抓取并核对后再删除。');
      const push = await readRemotePushTarget(repositoryPath, remote);
      if (!push.urls.length || push.fingerprint !== action.expectedRemotePushFingerprint) throw branchManagementFailure('ASTRAGIT_GIT_REMOTE_TARGET_CHANGED', '远程推送目标已变化，请重新打开删除窗口核对。');
      const expected = requireGitObjectId(action.expectedTargetHeadSha, 'remote branch head');
      const deleteArgs = ['push', '--no-follow-tags', `--force-with-lease=refs/heads/${branch}:${expected}`, '--', remote, `:refs/heads/${branch}`];
      try { return await finishProjectGitAction(repositoryPath, action.type, await runGit(repositoryPath, deleteArgs)); }
      catch (error) {
        const log = gitErrorOutput(error);
        const candidate = error as { interrupted?: boolean; stderr?: string; stdout?: string };
        if (push.urls.length === 1 && !candidate.interrupted && /\[rejected\][^\n]*\(stale info\)/u.test(candidate.stderr ?? '')) throw Object.assign(branchManagementFailure('ASTRAGIT_GIT_REMOTE_BRANCH_CHANGED', '服务器上的分支已变化，删除被拒绝。请重新抓取并核对后再删除。'), { details: log });
        if (push.urls.length === 1 && !candidate.interrupted && /\[remote rejected\]/u.test(candidate.stderr ?? '')) throw Object.assign(branchManagementFailure('ASTRAGIT_GIT_REMOTE_DELETE_REJECTED', '服务器拒绝删除该分支，请查看分支保护或服务端检查。'), { details: log });
        throw Object.assign(gitCoreError('ASTRAGIT_GIT_REMOTE_DELETE_OUTCOME_UNKNOWN', '未能确认所有远程目标的删除结果，请逐一核对服务器分支，不要直接重复删除。', log), { operationStatus: 'unknown_after_write', operationStage: 'command' });
      }
    }
    case 'cherry_pick_series': {
      const preview = await getProjectGitCommitReplaySeriesPreview(repositoryPath, action.input);
      if (!/^[a-f0-9]{64}$/u.test(action.expectedFingerprint) || action.expectedFingerprint !== preview.fingerprint) throw gitCommitReplayFailure('PREVIEW_CHANGED', '所选提交、顺序、选项或本地内容已变化，请重新核对后执行。');
      return finishProjectGitAction(repositoryPath, action.type, await runGitPreservingConflict(repositoryPath, gitCommitReplaySeriesArguments(preview), undefined, preview.input.revisions.join('\n') + '\n'));
    }
    case 'revert':
    case 'cherry_pick': {
      const input = parseGitCommitReplayInput({ kind: action.type, revision: action.revision, ...(action.mainline !== undefined ? { mainline: action.mainline } : {}), ...(action.commit !== undefined ? { commit: action.commit } : {}), ...(action.includeSourceId !== undefined ? { includeSourceId: action.includeSourceId } : {}) });
      const preview = await getProjectGitCommitReplayPreview(repositoryPath, input);
      if (action.expectedFingerprint !== undefined && (!/^[a-f0-9]{64}$/u.test(action.expectedFingerprint) || action.expectedFingerprint !== preview.fingerprint)) throw gitCommitReplayFailure('PREVIEW_CHANGED', '提交来源、父级、选项或本地内容已变化，请重新预览后执行。');
      args = gitCommitReplayArguments(preview, action.mainline);
      break;
    }
    case 'merge': {
      if ((action.expectedHeadSha !== undefined && action.expectedHeadSha !== context.headSha) || (action.expectedBranch !== undefined && action.expectedBranch !== context.branch)) throw branchManagementFailure('ASTRAGIT_GIT_MERGE_TARGET_CHANGED', '合入分支或提交已变化，本次未合并。请关闭合并窗口并刷新后重新确认。');
      const source = await selectedBranchReference(repositoryPath, context, action.branchName);
      if (action.expectedSourceHeadSha !== undefined && action.expectedSourceHeadSha !== await resolveCommit(repositoryPath, source)) throw branchManagementFailure('ASTRAGIT_GIT_MERGE_SOURCE_CHANGED', '来源分支已变化，本次未合并。请关闭合并窗口并刷新后重新确认。');
      args = ['merge', '--no-edit', ...(action.commitMerge !== undefined ? [action.commitMerge ? '--commit' : '--no-commit'] : []), ...(action.includeMergeLog !== undefined ? [action.includeMergeLog ? '--log' : '--no-log'] : []), ...(action.noFastForward !== undefined ? [action.noFastForward ? '--no-ff' : '--ff'] : []), source];
      break;
    }
    case 'rebase':
      args = ['rebase', await selectedBranchReference(repositoryPath, context, action.branchName)];
      break;
    case 'stash':
      args = ['stash', 'push', ...(action.includeUntracked ? ['-u'] : []), ...(action.keepIndex ? ['--keep-index'] : []), '-m', requireSafeGitText(action.message || 'AstraGit shelf', 'stash message')];
      break;
    case 'apply_stash':
    case 'drop_stash': {
      const stashRef = requireStashRef(action.stashRef);
      if (action.expectedStashHash !== undefined && await resolveCommit(repositoryPath, stashRef).catch(() => null) !== action.expectedStashHash) {
        throw Object.assign(gitCoreError('ASTRAGIT_GIT_STASH_REF_INVALID', 'The selected stash reference changed. Refresh the stash list and select the entry again.'), { operationStatus: 'failed_before_write' });
      }
      if (action.type === 'apply_stash' && action.expectedSwitchFingerprint !== undefined) {
        const preview = await previewBranchSwitch(context, context.detached ? { type: 'checkout_revision', revision: context.headSha } : { type: 'checkout', branchName: context.branch });
        if (preview.fingerprint !== action.expectedSwitchFingerprint || preview.changedFiles.length || action.pop || !action.expectedStashHash) {
          throw branchManagementFailure('ASTRAGIT_GIT_SWITCH_CHANGED', '恢复目标或工作区已变化，请重新检查后再恢复贮藏。');
        }
        // A concurrent stash can renumber stash@{n}. Apply the verified object,
        // keep the stash even after success and restore the staged selection.
        args = ['-c', 'submodule.recurse=false', 'stash', 'apply', '--index', action.expectedStashHash];
      } else if (action.type === 'drop_stash') args = ['stash', 'drop', stashRef];
      else args = ['stash', action.pop ? 'pop' : 'apply', stashRef];
      break;
    }
  }
  const conflictCapable =
    action.type === 'skip_integration' ||
    (action.type === 'subtree' && action.operation === 'pull') ||
    action.type === 'continue_integration' ||
    action.type === 'pull' ||
    action.type === 'merge' ||
    action.type === 'rebase' ||
    action.type === 'apply_stash' ||
    action.type === 'revert' ||
    action.type === 'cherry_pick';
  const operation = () => (conflictCapable ? runGitPreservingConflict(repositoryPath, args, skippedStep) : runGit(repositoryPath, args));
  const switchingAction = action.type === 'checkout' || action.type === 'checkout_revision' || action.type === 'create_branch' ? action : null;
  const switchingStatus = switchingAction ? await getGitStatus(repositoryPath).catch(error => { throw Object.assign(error as object, { operationStage: 'preflight', operationStatus: 'failed_before_write' }); }) : null;
  if (switchingAction && switchingStatus?.conflictFiles.length) {
    const conflictLog = [
      '$ git status --porcelain --untracked-files=all',
      ...switchingStatus.fileStatuses.filter((file) => file.category === 'conflict').map((file) => `${file.indexStatus}${file.workingTreeStatus} ${file.originalPath ? `${file.originalPath} -> ${file.path}` : file.path}`),
    ].join('\n');
    throw Object.assign(gitCoreError('ASTRAGIT_GIT_CHECKOUT_CONFLICTED', `当前仓库存在未解决的冲突，无法切换到${projectGitSwitchTarget(switchingAction)}。请先处理并确认冲突文件；本次切换未执行。`, conflictLog), { operationStage: 'preflight', operationStatus: 'failed_before_write', affectedFiles: switchingStatus.conflictFiles.slice(0, 200), affectedFileCount: switchingStatus.conflictFiles.length });
  }
  if (switchingAction && await readIntegrationState(repositoryPath)) throw Object.assign(gitCoreError('ASTRAGIT_GIT_CHECKOUT_INTEGRATION_ACTIVE', '当前提交整合尚未结束，本次切换未执行。请先继续或终止当前整合。'), { operationStage: 'preflight', operationStatus: 'failed_before_write', affectedFiles: switchingStatus!.fileStatuses.map(file => file.path).slice(0, 200), affectedFileCount: switchingStatus!.fileStatuses.length });
  let switchPreview: GitBranchSwitchPreview | undefined;
  if (switchingAction?.expectedSwitchFingerprint !== undefined) {
    switchPreview = await previewBranchSwitch(context, switchingAction);
    if (switchPreview.fingerprint !== switchingAction.expectedSwitchFingerprint || switchPreview.unchanged) {
      throw branchManagementFailure('ASTRAGIT_GIT_SWITCH_CHANGED', '分支、目标提交或本地修改已变化，未执行切换。请重新预检。');
    }
    // A tracked checkout needs the full remote ref for Git to configure its
    // upstream. All other creations can use the reviewed commit directly.
    if (switchingAction.type === 'create_branch') {
      if (switchPreview.upstreamRef) args.push('--track', switchPreview.upstreamRef);
      else args.push(switchPreview.targetSha);
    }
    // Override submodule.recurse, including for a parent with unselected children.
    args.splice(1, 0, '--no-recurse-submodules', '--no-guess', '--no-overwrite-ignore');
  }
  // 贮藏只由本次确认显式请求；保留该条目，不在目标分支自动恢复。
  let savedStash: string | null = null;
  if (switchingAction?.stashBeforeCheckout && (switchPreview?.changedFiles.length ?? switchingStatus!.fileStatuses.length)) {
    if (switchingAction.type === 'checkout') await assertNamedBranchExists(repositoryPath, switchingAction.branchName);
    const previous = await readCommitIfPresent(repositoryPath, 'refs/stash');
    try {
      // Stash can run a reset internally. Keep child worktrees out of that
      // reset even when the user normally enables submodule.recurse.
      const options = switchPreview ? ['-c', 'submodule.recurse=false'] : [];
      await runGit(repositoryPath, [...options, 'stash', 'push', '--include-untracked', '-m', `AstraGit: before switch from ${context.branch}`]);
      savedStash = await readCommitIfPresent(repositoryPath, 'refs/stash');
      if (!savedStash || savedStash === previous) throw new Error('Git did not confirm a new stash.');
      const remaining = switchPreview ? (await readSwitchState(repositoryPath)).files : (await getGitStatus(repositoryPath)).fileStatuses;
      if (remaining.length) throw new Error('Some local changes remain after stashing. Check submodule changes in their own repositories.');
    } catch (error) {
      const retained = savedStash ?? await readCommitIfPresent(repositoryPath, 'refs/stash');
      throw Object.assign(gitCoreError('ASTRAGIT_GIT_CHECKOUT_STASH_OUTCOME_UNKNOWN', '贮藏步骤未确认完成，尚未执行分支切换。请刷新并核对文件与贮藏列表，避免重复贮藏。', gitErrorOutput(error)), { operationStage: 'stash', operationStatus: 'unknown_after_write', ...(retained && retained !== previous ? { savedStash: retained } : {}) });
    }
  }
  try {
    if (switchPreview?.upstreamRef && switchingAction?.type === 'create_branch') {
      // A background fetch may have moved this ref during a slow stash.
      const remote = await readSwitchBranch(repositoryPath, switchPreview.upstreamRef);
      if (remote.sha !== switchPreview.targetSha) {
        throw branchManagementFailure('ASTRAGIT_GIT_SWITCH_CHANGED', '远程跟踪分支已变化，请重新预检。');
      }
    }
    const output = await operation();
    return await finishProjectGitAction(repositoryPath, action.type, { ...output, ...(savedStash ? { savedStash } : {}) });
  } catch (error) {
    if (savedStash) throw Object.assign(gitCoreError('ASTRAGIT_GIT_CHECKOUT_FAILED_STASH_PRESERVED', '本地修改已保存在贮藏中，但尚未确认切换完成。请刷新核对当前分支，再到贮藏区查看；不会自动恢复或删除贮藏。', gitErrorOutput(error)), { savedStash, operationStage: 'command', operationStatus: 'unknown_after_write' });
    if (switchingAction) throw classifyGitSwitchFailure(switchingAction, args, error, switchingStatus!.fileStatuses.flatMap(file => [file.path, ...(file.originalPath ? [file.originalPath] : [])]));
    throw error;
  }
}

export type ProjectGitSwitchAction = Extract<ProjectGitAction, { type: 'checkout' | 'checkout_revision' | 'create_branch' }>;

export interface GitBranchSwitchPreview {
  fingerprint: string;
  headSha: string;
  branch: string | null;
  targetSha: string;
  /** Exact existing or proposed upstream, never an abbreviated ref. */
  upstreamRef?: string;
  unchanged: boolean;
  changedFiles: string[];
  overlappingFiles: string[];
  submoduleHeads: Record<string, string>;
}

/** A set switches only explicitly listed repositories. A dirty child worktree is
 * not a file edit that can be stashed in its parent. Staged gitlinks, however,
 * must be handled by the user before changing the parent branch. */
async function readSwitchState(cwd: string) {
  const [index, status, integration] = await Promise.all([
    readIndexEntries(cwd),
    runGit(cwd, ['status', '--porcelain=v1', '-z', '--untracked-files=all', '--ignore-submodules=none']),
    readIntegrationState(cwd),
  ]);
  const links = indexGitlinks(index);
  const { fileStatuses, conflictFiles } = parseGitPorcelainStatus(status.stdout);
  if (integration || conflictFiles.length) {
    throw branchManagementFailure('ASTRAGIT_GIT_CHECKOUT_CONFLICTED', '请先完成当前 Git 操作并解决冲突，再切换分支组合。');
  }
  // Deleted and replaced gitlinks are absent from the new index. Consult the
  // old mode too so they cannot pass as ordinary, stashable file deletions.
  if (fileStatuses.some(file => ['D', 'R', 'T'].includes(file.indexStatus))) {
    const changes = await runGit(cwd, ['diff', '--cached', '--raw', '-z', '--no-renames', '--no-ext-diff', '--no-textconv', '--ignore-submodules=none', '--diff-filter=DT', 'HEAD', '--']);
    if (splitNullRecords(changes.stdout).some((record, i) => i % 2 === 0 && record.startsWith(':160000 '))) {
      throw branchManagementFailure('ASTRAGIT_GIT_SWITCH_STAGED_MODULE', '请先处理父仓库中已暂存的子模块引用。');
    }
  }
  const files = fileStatuses.filter(file => {
    if (!links.has(file.path)) return true;
    if (file.indexStatus !== ' ') throw branchManagementFailure('ASTRAGIT_GIT_SWITCH_STAGED_MODULE', '请先处理父仓库中已暂存的子模块引用。');
    return false;
  });
  return { links, files, index: indexFingerprintFor(index) };
}

async function readSwitchBranch(cwd: string, ref: string) {
  const output = await requireGitStdout(cwd, ['for-each-ref', '--format=%(refname)%09%(objectname)%09%(objecttype)%09%(symref)%09%(upstream)', ref]);
  const [, sha, type, symbolic, upstream] = output.split('\n').find(line => line.startsWith(ref + '\t'))?.split('\t') ?? [];
  if (!sha || type !== 'commit' || symbolic) {
    throw branchManagementFailure('ASTRAGIT_GIT_SWITCH_CHANGED', '所选分支已变化或不可用，请刷新后重新预检。');
  }
  return { sha, upstream: upstream || undefined };
}

/** Resolve the exact local targets again under the write gate before stashing
 * or switching. The preview never fetches, creates refs or updates the index. */
async function previewBranchSwitch(context: GitRepositoryContext, action: ProjectGitSwitchAction): Promise<GitBranchSwitchPreview> {
  const { topLevel: cwd, headSha } = context;
  if (!context.isRepository || !headSha) throw branchManagementFailure('ASTRAGIT_GIT_SWITCH_NO_HEAD', '请先在仓库中创建首次提交。');
  const branch = context.detached ? null : context.branch;
  let targetSha: string;
  let upstreamRef: string | undefined;
  if (action.type === 'checkout_revision') {
    if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u.test(action.revision)) throw branchManagementFailure('ASTRAGIT_GIT_REF_NOT_FOUND', '请选择完整的提交编号。');
    targetSha = await resolveCommit(cwd, action.revision);
  } else {
    const name = await assertGitBranchFormat(cwd, action.branchName, 'branch');
    const exists = context.localBranches.includes(name);
    if (!exists && context.localBranches.some(ref => name.startsWith(ref + '/') || ref.startsWith(name + '/'))) {
      throw branchManagementFailure('ASTRAGIT_GIT_BRANCH_NAME_CONFLICT', '目标名称与现有分支路径冲突，请更换目标分支。');
    }
    if (action.type === 'create_branch') {
      if (exists) {
        throw branchManagementFailure('ASTRAGIT_GIT_BRANCH_EXISTS', '本地已有同名分支，请核对后选择。');
      }
      if (action.trackRemote) {
        const remoteRef = action.baseRef?.startsWith('refs/remotes/') ? action.baseRef.slice(13) : '';
        const remote = splitGitRemoteBranch(remoteRef, context.remotes);
        if (!remote || remote.branch === 'HEAD' || !context.remoteBranches.includes(remoteRef)) {
          throw branchManagementFailure('ASTRAGIT_GIT_SWITCH_REMOTE_MISSING', '未找到远程跟踪分支，请先抓取并重新选择。');
        }
        upstreamRef = 'refs/remotes/' + remoteRef;
        targetSha = (await readSwitchBranch(cwd, upstreamRef)).sha;
      } else if (action.baseRef?.startsWith('refs/heads/')) {
        if (!context.localBranches.includes(action.baseRef.slice(11))) {
          throw branchManagementFailure('ASTRAGIT_GIT_SWITCH_BASE_MISSING', '本地起点分支已不存在，请更换起点。');
        }
        targetSha = (await readSwitchBranch(cwd, action.baseRef)).sha;
      } else {
        if (action.baseRef && !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u.test(action.baseRef)) {
          throw branchManagementFailure('ASTRAGIT_GIT_SWITCH_BASE_MISSING', '请选择本地分支或完整的起点提交。');
        }
        targetSha = action.baseRef ? await resolveCommit(cwd, action.baseRef) : headSha;
      }
    } else {
      if (!exists) throw branchManagementFailure('ASTRAGIT_GIT_BRANCH_NOT_FOUND', '本地分支已不存在，请编辑组合后重试。');
      if (name !== branch && context.worktrees.some(worktree => worktree.branch === name)) {
        throw branchManagementFailure('ASTRAGIT_GIT_BRANCH_CHECKED_OUT', '目标分支已在其他工作树中签出。');
      }
      const local = await readSwitchBranch(cwd, localBranchRef(name));
      targetSha = local.sha;
      upstreamRef = local.upstream;
    }
  }
  const state = await readSwitchState(cwd);
  // A path touched on both sides is a warning. Native switch remains the
  // authority on whether a local edit can safely travel to the target.
  let overlappingFiles: string[] = [];
  if (headSha !== targetSha && state.files.length) {
    const changes = await runGit(cwd, ['diff-tree', '-r', '-z', '--name-only', '--no-commit-id', '--no-renames', '--ignore-submodules=none', '--no-ext-diff', '--no-textconv', headSha, targetSha, '--']);
    const touched = new Set(splitNullRecords(changes.stdout));
    overlappingFiles = state.files.filter(file => touched.has(file.path) || file.originalPath && touched.has(file.originalPath)).map(file => file.path);
  }
  const links = new Map<string, string>();
  if (state.links.size) {
    const tree = await requireGitStdout(cwd, ['--literal-pathspecs', 'ls-tree', '-z', targetSha, '--', ...state.links.keys()]);
    for (const match of tree.matchAll(/(?:^|\0)160000 commit ([a-f0-9]+)\t([^\0]+)/gu)) links.set(match[2]!, match[1]!);
    for (const path of state.links.keys()) {
      if (!links.has(path)) throw branchManagementFailure('ASTRAGIT_GIT_SWITCH_MODULE_CHANGED', `目标版本移除了子模块“${path}”，请单独切换并核对目录。`);
    }
  }
  const stamps = await mapWithConcurrency(state.files, 8, async file => {
    const stat = await lstat(join(cwd, file.path)).catch(error => {
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null;
      throw error;
    });
    return [file, stat?.size, stat?.mtimeMs, stat?.ctimeMs];
  });
  const target = action.type === 'checkout_revision' ? null : action.branchName;
  const base = action.type === 'create_branch' ? action.baseRef : undefined;
  const fingerprint = createHash('sha256').update(JSON.stringify([branch, headSha, action.type, target, targetSha, base, upstreamRef, state.index, stamps])).digest('hex');
  const unchanged = action.type !== 'create_branch' && branch === target && headSha === targetSha;
  return { fingerprint, headSha, branch, targetSha, upstreamRef, unchanged, changedFiles: state.files.map(file => file.path), overlappingFiles, submoduleHeads: Object.fromEntries(links) };
}

export function getProjectGitBranchSwitchPreview(cwd: string, action: ProjectGitSwitchAction, signal?: AbortSignal) {
  const execution = projectGitExecution.getStore();
  return projectGitExecution.run({ ...execution, signal, env: { ...execution?.env, GIT_OPTIONAL_LOCKS: '0' } }, async () => {
    const context = await getGitRepositoryContext(cwd, signal);
    if (context.topLevel !== canonicalFilesystemPath(cwd)) throw branchManagementFailure('ASTRAGIT_GIT_REPOSITORY_REQUIRED', '仓库已变化，请刷新工作台。');
    return previewBranchSwitch(context, action);
  });
}

function branchManagementFailure(code: string, message: string): Error & { code: string } {
  return Object.assign(gitCoreError(code, message), { operationStage: 'preflight', operationStatus: 'failed_before_write' });
}

async function selectedBranchReference(cwd: string, context: GitRepositoryContext, value: string): Promise<string> {
  const branch = await assertGitBranchFormat(cwd, value, 'branch');
  if (branch.startsWith('refs/heads/') || branch.startsWith('refs/remotes/')) {
    await requireGitStdout(cwd, ['show-ref', '--verify', '--hash', branch]).catch(() => { throw branchManagementFailure('ASTRAGIT_GIT_BRANCH_NOT_FOUND', '所选分支已不存在，请刷新分支列表。'); });
    return branch;
  }
  if (context.localBranches.includes(branch)) return localBranchRef(branch);
  if (context.remoteBranches.includes(branch)) return `refs/remotes/${branch}`;
  return branch;
}

function projectGitSwitchTarget(action: ProjectGitSwitchAction): string {
  if (action.type === 'checkout') return `分支“${action.branchName}”`;
  if (action.type === 'checkout_revision') return `所选提交“${action.revision}”`;
  return `新分支“${action.branchName}”`;
}

/** 把 Git 的保护性拒绝转换为可执行的用户提示；原始输出只进入详情，不作为摘要。 */
function classifyGitSwitchFailure(action: ProjectGitSwitchAction, args: string[], error: unknown, knownPaths: string[]): Error & { code: string; details?: string } {
  const existing = error as { code?: unknown } | null;
  if (typeof existing?.code === 'string' && existing.code !== 'ASTRAGIT_GIT_COMMAND_FAILED' && existing.code !== 'ASTRAGIT_GIT_LOCAL_CHANGES_BLOCKED') return error as Error & { code: string; details?: string };
  const output = gitErrorOutput(error);
  const command = formatGitCommand(args, false);
  const details = [`$ ${command}`, output].join('\n');
  const rejected = (code: string, message: string, blockedBy?: string) => Object.assign(gitCoreError(code, message, details), { command, operationStage: 'command', operationStatus: 'failed_before_write', ...(blockedBy ? { blockedBy } : {}) });
  const target = projectGitSwitchTarget(action);
  if (/(?:already (?:used by|checked out(?: in| at)?|in use).*worktree|is already used by worktree|is already checked out)/iu.test(output)) {
    return rejected('ASTRAGIT_GIT_CHECKOUT_BRANCH_IN_USE', `无法切换到${target}：该分支已在其他工作区中使用。请先在其他工作区切换到别的分支，或在对应工作区继续操作；本次切换未执行。`);
  }
  const trackedChanges =
    /(?:local changes to the following files would be overwritten by (?:checkout|switch)|your local changes[\s\S]*would be overwritten by (?:checkout|switch)|please commit your changes or stash them before you switch branches)/iu.test(
      output,
    );
  const untrackedFiles = /(?:following )?untracked working tree files would be overwritten by (?:checkout|switch)/iu.test(output);
  if (trackedChanges || untrackedFiles) {
    const kind = trackedChanges && untrackedFiles ? '未提交修改和未跟踪文件' : trackedChanges ? '未提交修改' : '未跟踪文件';
    return Object.assign(rejected('ASTRAGIT_GIT_CHECKOUT_BLOCKED', `无法切换到${target}：当前工作区的${kind}会被目标内容覆盖。切换未执行；请先提交、贮藏（包含相关未跟踪文件），或检查后放弃/移开相关文件。`, trackedChanges && untrackedFiles ? 'both' : trackedChanges ? 'tracked' : 'untracked'), gitOverwriteFiles(output, knownPaths));
  }
  if (/invalid reference|invalid branch name|pathspec [^\n]*did not match|not a valid object name/iu.test(output)) return rejected('ASTRAGIT_GIT_BRANCH_NOT_FOUND', `找不到${target}，请刷新分支列表后重试。`);
  return Object.assign(gitCoreError('ASTRAGIT_GIT_SWITCH_FAILED', `切换到${target}未完成，Git 未确认是否修改了工作区。请刷新仓库状态并查看错误详情后再继续。`, details), { command, operationStage: 'command', operationStatus: 'unknown_after_write' });
}

/** Only read paths from Git's overwrite diagnostic blocks, never arbitrary log lines. */
function gitOverwriteFiles(output: string, knownPaths: string[]): { affectedFiles: string[]; affectedFileCount: number } {
  const paths = new Set<string>();
  const known = new Set(knownPaths);
  // Some Git versions print these paths verbatim, including embedded newlines.
  // Prefer the longest canonical status path so a file named "a" is not confused
  // with a different file named "a\nb". Never offer a path inferred from a log.
  const names = [...known].sort((a, b) => b.length - a.length);
  let inFiles = false;
  for (let offset = 0; offset < output.length;) {
    const end = output.indexOf('\n', offset);
    const line = output.slice(offset, end < 0 ? output.length : end);
    const start = offset;
    offset = end < 0 ? output.length : end + 1;
    if (/(?:following files|untracked working tree files) would be overwritten by (?:checkout|switch|merge):\s*$/iu.test(line)) { inFiles = true; continue; }
    if (!inFiles) continue;
    if (!line.startsWith('\t')) { inFiles = false; continue; }
    const literal = names.find(path => output.startsWith(`\t${path}\n`, start));
    const path = literal ?? decodeGitDiagnosticPath(line.slice(1));
    if (literal) offset = start + literal.length + 2;
    if (path && known.has(path) && !path.includes('\0') && !path.startsWith('/') && !path.split('/').includes('..')) paths.add(path);
  }
  return { affectedFiles: [...paths].slice(0, 200), affectedFileCount: paths.size };
}

/** Git C-quotes UTF-8 octets, tabs and newlines even when a filename is valid. */

function gitErrorOutput(error: unknown): string {
  if (!error || typeof error !== 'object') return typeof error === 'string' ? error : 'Git 命令执行失败。';
  const candidate = error as { message?: unknown; stderr?: unknown; stdout?: unknown };
  return (
    [candidate.stderr, candidate.stdout, candidate.message]
      .filter((value): value is string => typeof value === 'string' && Boolean(value.trim()))
      .map((value) => value.trim())
      .join('\n') || 'Git 命令执行失败。'
  );
}

async function finishProjectGitAction(repositoryPath: string, action: ProjectGitAction['type'], output: GitRunnerResult): Promise<ProjectGitActionResult> {
  let nextContext: GitRepositoryContext;
  let nextStatus: GitStatusSummary;
  try {
    nextContext = await getGitRepositoryContext(repositoryPath);
    if (!nextContext.isRepository) throw new Error('Git repository is no longer available.');
    nextStatus = await getGitStatus(repositoryPath);
    if (!nextStatus.isRepository) throw new Error('Git status could not be read after the action.');
  } catch (error) {
    throw Object.assign(gitCoreError('ASTRAGIT_GIT_ACTION_STATE_READ_FAILED', 'Git 命令已结束，但读取操作后状态失败。请刷新核对结果，避免重复执行。', [gitErrorOutput(error), output.stdout, output.stderr].filter(Boolean).join('\n')), { cause: error, operationStage: 'refresh', operationStatus: 'unknown_after_write' });
  }
  return {
    action,
    outcome: nextStatus.conflictFiles.length > 0 ? 'conflict' : 'completed',
    branch: nextContext.branch,
    headSha: nextContext.headSha,
    conflictFiles: nextStatus.conflictFiles,
    stdout: redactGitOutput(output.stdout),
    stderr: redactGitOutput(output.stderr),
    ...(output.operationStage ? { operationStage: output.operationStage } : {}),
    ...(output.savedStash ? { savedStash: output.savedStash } : {}),
  };
}

async function executeProjectGitUpdate(repositoryPath: string, strategy: 'merge' | 'rebase' | 'reset', smart: boolean): Promise<GitRunnerResult> {
  const context = await getGitRepositoryContext(repositoryPath);
  requireNamedCurrentBranch(context);
  const upstream = await readGitStdout(repositoryPath, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{upstream}']);
  if (!upstream) throw gitCoreError('ASTRAGIT_GIT_UPSTREAM_REQUIRED', `Current branch ${context.branch} does not track a remote branch.`);
  await resolveCommit(repositoryPath, upstream);
  const operation = async (): Promise<GitRunnerResult> => {
    const fetched = await runGit(repositoryPath, ['fetch', '--all', '--prune']);
    try {
      const integrated =
        strategy === 'reset'
          ? await runGit(repositoryPath, ['reset', '--hard', upstream])
          : strategy === 'rebase'
            ? await runGitPreservingConflict(repositoryPath, ['rebase', upstream])
            : await runGitPreservingConflict(repositoryPath, ['merge', '--no-edit', upstream]);
      return combineGitRunnerResults(fetched, integrated);
    } catch (error) {
      // 抓取已经完成；即使后续集成被保护性拒绝，也不能把整次更新说成未写入。
      if (error instanceof Error) Object.assign(error, { operationStatus: 'unknown_after_write' });
      throw error;
    }
  };
  return smart ? runWithSmartStash(repositoryPath, 'Smart Update', operation) : operation();
}

async function runWithSmartStash(repositoryPath: string, label: string, operation: () => Promise<GitRunnerResult>): Promise<GitRunnerResult> {
  const before = await getGitStatus(repositoryPath);
  if (!before.isRepository) throw gitCoreError('ASTRAGIT_GIT_REPOSITORY_REQUIRED', '仓库已不可用，请重新载入后再更新。');
  if (before.conflictFiles.length > 0) throw gitCoreError('ASTRAGIT_GIT_CONFLICT_IN_PROGRESS', 'Resolve the current Git conflicts before starting another smart operation.');
  if (before.clean) return operation();
  const message = `AstraGit ${label} ${new Date().toISOString()}`;
  const saved = await runGit(repositoryPath, ['stash', 'push', '-u', '-m', message]);
  const stashHash = await requireGitStdout(repositoryPath, ['rev-parse', 'refs/stash']);
  let operated: GitRunnerResult;
  try {
    operated = await operation();
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'Git operation failed.';
    const operatedStatus = await readSmartOperationStatus(repositoryPath, stashHash, error);
    if (operatedStatus.conflictFiles.length === 0) {
      try {
        const restoration = await restoreSmartStash(repositoryPath, stashHash);
        if (restoration.conflict) return combineGitRunnerResults(saved, restoration.output, { stdout: '', stderr: `${reason} Restoring local changes caused conflicts; stash ${stashHash.slice(0, 8)} was preserved.`, operationStage: 'restore', savedStash: stashHash });
        throw Object.assign(gitCoreError('ASTRAGIT_GIT_SMART_OPERATION_FAILED_RESTORED', '更新未完成，已恢复先前贮藏的本地修改。请刷新并核对更新结果。', gitErrorOutput(error)), { cause: error, operationStage: 'restore', operationStatus: 'unknown_after_write' });
      } catch (restoreError) {
        if (restoreError instanceof Error && 'code' in restoreError && restoreError.code === 'ASTRAGIT_GIT_SMART_OPERATION_FAILED_RESTORED') throw restoreError;
        const restoreReason = restoreError instanceof Error ? restoreError.message : 'Local changes could not be restored.';
        throw Object.assign(gitCoreError('ASTRAGIT_GIT_SMART_OPERATION_FAILED_STASH_PRESERVED', `更新及恢复本地修改未完成；先前修改仍保存在贮藏 ${stashHash.slice(0, 8)}，请刷新状态后检查。`, `${gitErrorOutput(error)}\n${restoreReason}`), { cause: error, operationStage: 'restore', operationStatus: 'unknown_after_write', savedStash: stashHash });
      }
    }
    throw Object.assign(gitCoreError('ASTRAGIT_GIT_SMART_OPERATION_FAILED_STASH_PRESERVED', `更新未完成；先前修改仍保存在贮藏 ${stashHash.slice(0, 8)}，请先处理当前冲突。`, gitErrorOutput(error)), { cause: error, operationStage: 'integration', operationStatus: 'unknown_after_write', savedStash: stashHash });
  }
  const operatedStatus = await readSmartOperationStatus(repositoryPath, stashHash);
  if (operatedStatus.conflictFiles.length > 0) {
    return combineGitRunnerResults(saved, operated, {
      stdout: '',
      stderr: `Local changes remain saved in stash ${stashHash.slice(0, 8)} until the update conflict is resolved.`,
      operationStage: 'integration', savedStash: stashHash,
    });
  }
  let restoration: Awaited<ReturnType<typeof restoreSmartStash>>;
  try { restoration = await restoreSmartStash(repositoryPath, stashHash); }
  catch (error) {
    throw Object.assign(gitCoreError('ASTRAGIT_GIT_SMART_RESTORE_FAILED', `更新命令已完成，但恢复本地修改未完成；先前修改仍保存在贮藏 ${stashHash.slice(0, 8)}。请刷新并核对仓库状态。`, gitErrorOutput(error)), { cause: error, operationStage: 'restore', operationStatus: 'unknown_after_write', savedStash: stashHash });
  }
  if (restoration.conflict) {
    return combineGitRunnerResults(saved, operated, restoration.output, {
      stdout: '',
      stderr: `Restoring local changes caused conflicts. Stash ${stashHash.slice(0, 8)} was preserved.`,
      operationStage: 'restore', savedStash: stashHash,
    });
  }
  return combineGitRunnerResults(saved, operated, restoration.output);
}

async function readSmartOperationStatus(repositoryPath: string, stashHash: string, operationError?: unknown): Promise<GitStatusSummary> {
  try {
    const status = await getGitStatus(repositoryPath);
    if (!status.isRepository) throw gitCoreError('ASTRAGIT_GIT_STATE_READ_FAILED', '更新后仓库已不可用。');
    return status;
  } catch (error) {
    throw Object.assign(gitCoreError('ASTRAGIT_GIT_SMART_STATUS_UNCONFIRMED', `更新后未能核实仓库状态，先前本地修改保存在贮藏 ${stashHash.slice(0, 8)}。请刷新并核对；本次没有继续自动恢复或删除贮藏。`, [operationError ? gitErrorOutput(operationError) : '', gitErrorOutput(error)].filter(Boolean).join('\n')), { cause: error, operationStage: 'refresh', operationStatus: 'unknown_after_write', savedStash: stashHash });
  }
}

async function restoreSmartStash(repositoryPath: string, stashHash: string): Promise<{ output: GitRunnerResult; conflict: boolean }> {
  const restored = await runGitPreservingConflict(repositoryPath, ['stash', 'apply', '--index', stashHash]);
  const restoredStatus = await getGitStatus(repositoryPath);
  if (!restoredStatus.isRepository) throw gitCoreError('ASTRAGIT_GIT_STATE_READ_FAILED', '恢复命令已结束，但仓库状态不可读，未删除贮藏。');
  if (restoredStatus.conflictFiles.length > 0) return { output: restored, conflict: true };
  const stashList = await readGitStdout(repositoryPath, ['stash', 'list', '--format=%gd%x1f%H']);
  const stashRef = splitLines(stashList)
    .map((line) => line.split('\x1f'))
    .find(([, hash]) => hash === stashHash)?.[0];
  let dropped: GitRunnerResult = { stdout: '', stderr: '' };
  if (stashRef) {
    try {
      dropped = await runGit(repositoryPath, ['stash', 'drop', stashRef]);
    } catch (error) {
      dropped = { stdout: '', stderr: `Local changes were restored, but temporary stash ${stashHash.slice(0, 8)} could not be removed: ${error instanceof Error ? error.message : 'unknown error'}` };
    }
  }
  return { output: combineGitRunnerResults(restored, dropped), conflict: false };
}

function combineGitRunnerResults(...results: GitRunnerResult[]): GitRunnerResult {
  const lastStage = [...results].reverse().find((result) => result.operationStage)?.operationStage;
  const lastStash = [...results].reverse().find((result) => result.savedStash)?.savedStash;
  return {
    stdout: results
      .map((result) => result.stdout.trim())
      .filter(Boolean)
      .join('\n'),
    stderr: results
      .map((result) => result.stderr.trim())
      .filter(Boolean)
      .join('\n'),
    ...(lastStage ? { operationStage: lastStage } : {}),
    ...(lastStash ? { savedStash: lastStash } : {}),
  };
}

function requireNamedCurrentBranch(context: GitRepositoryContext): string {
  if (context.detached) throw gitCoreError('ASTRAGIT_GIT_NAMED_BRANCH_REQUIRED', 'This action requires a current named branch. Create or check out a local branch first.');
  return context.branch;
}

/** 读取一个精确提交或贮藏的文件和差异，供独立 Repository Diff 与历史检查器复用。 */
export async function getProjectGitCommitDetail(cwd: string, commitHash: string, signal?: AbortSignal, options: { requireRoot?: boolean } = {}): Promise<ProjectGitCommitDetail> {
  signal?.throwIfAborted();
  const requestedRevision = requireSafeGitText(commitHash, 'Git revision');
  const stashRef = /^stash@\{\d+\}$/u.test(requestedRevision) ? requireStashRef(requestedRevision) : null;
  const { root, revision } = await readQueryLocation(cwd, options, stashRef ?? requestedRevision, signal);
  const commit = revision ?? await resolveCommit(root, stashRef ?? requestedRevision, signal);
  const reader = gitDiffReader(root, fileHistoryRuntime(signal));
  const fileList = readGitDiffMetadata(reader, stashRef
    ? ['stash', 'show', '--include-untracked', ...gitDisplayDiffMetadataOptions, '--numstat', '-z', commit]
    : ['show', '--format=', ...gitDisplayDiffMetadataOptions, '--diff-merges=first-parent', '--numstat', '-z', commit])
    .then(text => parseGitNumStat(text, true));
  const [rawMetadata, files, diff] = await awaitGitDiffReads(reader, [
    readGitDiffMetadata(reader, ['show', '-s', '--date=iso-strict', '--format=%H%x00%h%x00%s%x00%an%x00%aI%x00%P%x00%B%x00', commit]),
    fileList,
    readGitDisplayDiff(reader, stashRef
      ? ['stash', 'show', '--include-untracked', '--patch', ...gitDisplayDiffOptions, commit]
      : ['show', '--format=', ...gitDisplayDiffOptions, '--diff-merges=first-parent', commit], fileList.then(items => items.map(file => file.path))),
  ]);
  // The trailing record separator is followed by show's output newline, not part of the message.
  const metadata = rawMetadata.replace(/\r?\n$/u, '');
  const fields = metadata.split('\0');
  if (fields.length !== 8) throw gitCoreError('ASTRAGIT_GIT_DIFF_READ_FAILED', '无法完整读取提交元数据，请重新读取。');
  const [hash = commit, shortHash = commit.slice(0, 8), subject = '', author = '', authoredAt = '', parents = '', fullMessage = ''] = fields;
  signal?.throwIfAborted();
  if (!stashRef && parents.split(' ').filter(Boolean).length > 1) diff.comparisonParent = parents.split(' ')[0];
  return {
    commit: { hash, shortHash, subject, author, authoredAt, parentHashes: splitLines(parents.replace(/\s+/gu, '\n')) },
    body: fullMessage.trim(),
    fullMessage,
    parentHashes: splitLines(parents.replace(/\s+/gu, '\n')),
    files,
    diff,
  };
}

/** 读取所选分支与当前分支或工作区的差异；只解析受 Git 校验的 ref。 */
export async function getProjectGitComparisonDiff(cwd: string, branchName: string, mode: 'current' | 'working-tree', options: { requireRoot?: boolean } = {}): Promise<GitDiffSummary> {
  const ref = requireSafeGitText(branchName, 'Git revision');
  const { root, revision } = await readQueryLocation(cwd, options, ref);
  const reader = gitDiffReader(root, fileHistoryRuntime());
  const commit = revision ?? await resolveCommit(root, ref);
  const scope = mode === 'working-tree' ? [commit] : [commit, await resolveCommit(root, 'HEAD')];
  const names = readGitDiffMetadata(reader, ['diff', ...gitDisplayDiffMetadataOptions, '--name-only', '-z', ...scope, '--', '.']).then(splitNullRecords);
  return readGitDisplayDiff(reader, ['diff', ...gitDisplayDiffOptions, ...scope, '--', '.'], names);
}

/** Compare two selected commits directly, never via HEAD or their merge base. */
export async function getProjectGitRevisionsDiff(cwd: string, revisions: [string, string], signal?: AbortSignal): Promise<GitRevisionComparison> {
  if (!Array.isArray(revisions) || revisions.length !== 2 || revisions.some(ref => typeof ref !== 'string' || !ref || ref.length > 4096 || ref.includes('\0'))) throw gitCoreError('ASTRAGIT_GIT_COMPARISON_INVALID', '请选择两个有效提交进行比较。');
  const reader = gitDiffReader(cwd, fileHistoryRuntime(signal));
  const fixed = await awaitGitDiffReads(reader, [reader.initializeWithRevision(revisions[0]), reader.revision(revisions[1])]);
  if (fixed.some(ref => !ref)) throw gitCoreError('ASTRAGIT_GIT_COMPARISON_INVALID', '所选版本还没有提交，无法进行两提交比较。');
  const fileList = readGitDiffMetadata(reader, ['diff', ...gitDisplayDiffMetadataOptions, '--numstat', '-z', ...fixed, '--', '.'])
    .then(text => parseGitNumStat(text, true));
  const [files, diff] = await awaitGitDiffReads(reader, [
    fileList,
    readGitDisplayDiff(reader, ['diff', ...gitDisplayDiffOptions, ...fixed, '--', '.'], fileList.then(items => items.map(file => file.path))),
  ]);
  return { revisions: fixed, files, diff };
}

function parseProjectGitStashes(stdout: string): ProjectGitStashEntry[] {
  return splitLines(stdout)
    .map((line) => {
      const [ref = '', hash = '', subject = '', author = '', authoredAt = ''] = line.split('\x1f');
      return { ref, hash, subject, author, authoredAt };
    })
    .filter((entry) => entry.ref.length > 0 && entry.hash.length > 0);
}

/** Git 一次性返回所有本地分支的上游及差异，避免为每个分支额外启动 rev-list。 */
function parseProjectGitBranchTracking(stdout: string, remotes: string[]): {
  upstreams: Record<string, string>;
  divergences: Record<string, { ahead: number; behind: number }>;
  upstreamRefs: Record<string, string>;
  remoteUpstreams: Record<string, { remote: string; branch: string }>;
  localHeads: Record<string, string>;
  remoteHeads: Record<string, string>;
  remoteDefaultBranches: string[];
} {
  const rows = splitLines(stdout).map((line) => {
    const [ref = '', symbolic = '', upstream = '', track = '', head = '', upstreamRef = '', remote = '', remoteRef = ''] = line.split('\t');
    const ahead = Number.parseInt(track.match(/\bahead (\d+)\b/u)?.[1] ?? '0', 10) || 0;
    const behind = Number.parseInt(track.match(/\bbehind (\d+)\b/u)?.[1] ?? '0', 10) || 0;
    return { upstream, ahead, behind, head, upstreamRef, ref, symbolic, remote, remoteRef };
  });
  const local = rows.filter(row => row.ref.startsWith('refs/heads/'));
  return {
    upstreams: Object.fromEntries(local.map(row => [row.ref.slice(11), row.upstream])),
    divergences: Object.fromEntries(local.filter(row => row.upstream).map(row => [row.ref.slice(11), { ahead: row.ahead, behind: row.behind }])),
    upstreamRefs: Object.fromEntries(local.map(row => [row.ref.slice(11), row.upstreamRef])),
    remoteUpstreams: Object.fromEntries(local.flatMap(row => {
      if (row.symbolic || !row.remote || row.remote === '.' || !row.remoteRef.startsWith('refs/heads/')) return [];
      const branch = row.remoteRef.slice(11);
      // The remote deletion action verifies the canonical tracking ref before pushing.
      return row.upstreamRef === `refs/remotes/${row.remote}/${branch}`
        ? [[row.ref.slice(11), { remote: row.remote, branch }]] : [];
    })),
    localHeads: Object.fromEntries(local.filter(row => /^[a-f0-9]{40,64}$/u.test(row.head)).map(row => [row.ref.slice(11), row.head])),
    remoteDefaultBranches: remotes.flatMap(remote => {
      const prefix = `refs/remotes/${remote}/`;
      const target = rows.find(row => row.ref === `${prefix}HEAD`)?.symbolic;
      return target?.startsWith(prefix) ? [target.slice('refs/remotes/'.length)] : [];
    }),
    remoteHeads: Object.fromEntries(rows.filter(row => row.ref.startsWith('refs/remotes/') && !(row.symbolic && row.ref.endsWith('/HEAD')) && /^[a-f0-9]{40,64}$/u.test(row.head)).map(row => [row.ref.slice(13), row.head])),
  };
}

async function readProjectGitRecentRefs(cwd: string, reflog: string, context: GitRepositoryContext, tags: string[]): Promise<ProjectGitRecentRef[]> {
  const local = new Set(context.localBranches);
  const remote = new Set(context.remoteBranches);
  const tagSet = new Set(tags);
  const candidates = splitLines(reflog)
    .flatMap((subject) => {
      const match = /^checkout: moving from .+ to (.+)$/u.exec(subject);
      return match?.[1]?.trim() ? [match[1].trim()] : [];
    })
    .filter((ref, index, values) => ref !== context.branch && values.indexOf(ref) === index)
    .slice(0, 12);
  if (!candidates.length) return [];
  // Reflog subjects contain deleted branches and abbreviated revisions as well as
  // live refs. Verify all candidates as commits in one Git process, in input order.
  const input = candidates.map(ref => `${ref}^{commit}\n`).join('');
  const types = await runGit(cwd, ['cat-file', '--batch-check=%(objecttype)'], input)
    .then(result => splitLines(result.stdout), () => []);
  // A failed batch must not hide every other valid checkout.
  const valid = types.length === candidates.length
    ? types.map(type => type === 'commit')
    : await Promise.all(candidates.map(ref => resolveCommit(cwd, ref).then(() => true, () => false)));
  return candidates.flatMap((ref, index): ProjectGitRecentRef[] => {
    if (!valid[index]) return [];
    const kind = local.has(ref) ? 'local' : remote.has(ref) ? 'remote' : tagSet.has(ref) ? 'tag' : 'revision';
    return [{ ref, kind }];
  });
}

function requireKnownRemote(context: GitRepositoryContext, requested?: string): string {
  const remote = requested?.trim() || (context.remotes.includes('origin') ? 'origin' : context.remotes[0]);
  if (!remote || remote.startsWith('-') || remote.includes('\0') || !context.remotes.includes(remote)) throw gitCoreError('ASTRAGIT_GIT_REMOTE_REQUIRED', 'A configured repository remote is required.');
  return remote;
}

function requireRepositoryPaths(repositoryPath: string, paths: string[]): string[] {
  const normalized = Array.from(new Set(paths));
  if (normalized.length === 0) throw gitCoreError('ASTRAGIT_GIT_PATH_REQUIRED', 'At least one repository path is required.');
  for (const path of normalized) {
    if (!path || isAbsolute(path) || path.includes('\0')) throw gitCoreError('ASTRAGIT_GIT_PATH_INVALID', `Invalid repository path: ${path}`);
    const target = resolve(repositoryPath, path);
    const targetRelative = relative(repositoryPath, target);
    if (targetRelative === '..' || targetRelative.startsWith(`..${sep}`) || isAbsolute(targetRelative)) throw gitCoreError('ASTRAGIT_GIT_PATH_INVALID', `Repository path is outside the selected repository: ${path}`);
  }
  return normalized;
}

function untrackedFilesChanged(paths: string[]) {
  return Object.assign(gitCoreError('ASTRAGIT_GIT_DELETE_UNTRACKED_CHANGED', '所选路径已发生变化，请刷新后重新选择未跟踪文件。'), {
    operationStage: 'preflight', operationStatus: 'failed_before_write', affectedFiles: paths.slice(0, 200), affectedFileCount: paths.length,
  });
}

async function inspectUntrackedFile(root: string, path: string) {
  const segments = path.split('/');
  let directory = root;
  try {
    for (const segment of segments.slice(0, -1)) {
      directory = join(directory, segment);
      if (!(await lstat(directory)).isDirectory()) throw untrackedFilesChanged([path]);
    }
    const absolute = join(directory, segments.at(-1)!);
    const entry = await lstat(absolute, { bigint: true });
    if (!entry.isFile() && !entry.isSymbolicLink()) throw untrackedFilesChanged([path]);
    return { absolute, dev: entry.dev, ino: entry.ino };
  } catch (error) {
    if (['ENOENT', 'ENOTDIR'].includes((error as NodeJS.ErrnoException).code ?? '')) throw untrackedFilesChanged([path]);
    throw error;
  }
}

async function deleteUntrackedFiles(repositoryPath: string, selection: string[]): Promise<GitRunnerResult> {
  const paths = requireRepositoryPaths(repositoryPath, selection);
  const root = await realpath(repositoryPath);
  const porcelain = await readRootWorktreeStatus(root, fileHistoryRuntime());
  const untracked = new Set(parseGitPorcelainStatus(porcelain ?? '').fileStatuses
    .filter(file => file.category === 'untracked' && !file.path.endsWith('/'))
    .map(file => file.path));
  const invalid = paths.filter(path => !untracked.has(path));
  if (invalid.length) throw untrackedFilesChanged(invalid);

  const execution = projectGitExecution.getStore();
  const targets = [];
  for (const path of paths) {
    execution?.signal?.throwIfAborted();
    targets.push({ path, ...await inspectUntrackedFile(root, path) });
  }
  await execution?.onCommand?.(`[AstraGit] delete ${targets.length} untracked file(s)`);
  const deleted: string[] = [];
  for (const target of targets) {
    try {
      const current = await inspectUntrackedFile(root, target.path);
      if (current.dev !== target.dev || current.ino !== target.ino) throw untrackedFilesChanged([target.path]);
      execution?.signal?.throwIfAborted();
      await unlink(current.absolute);
      deleted.push(target.path);
    } catch (error) {
      if (!deleted.length && (error as NodeJS.ErrnoException).code === 'ASTRAGIT_GIT_DELETE_UNTRACKED_CHANGED') throw error;
      const detail = [JSON.stringify(target.path), gitErrorOutput(error), ...deleted.map(path => `Deleted ${JSON.stringify(path)}`)].filter(Boolean).join('\n');
      throw Object.assign(gitCoreError('ASTRAGIT_GIT_DELETE_UNTRACKED_FAILED', '未能删除全部所选文件，请刷新仓库并核对剩余文件。', detail), {
        operationStage: 'command', operationStatus: deleted.length ? 'unknown_after_write' : 'failed_before_write', affectedFiles: [target.path], affectedFileCount: 1,
      });
    }
  }
  return { stdout: deleted.map(path => `Deleted ${JSON.stringify(path)}`).join('\n'), stderr: '' };
}

function requireStashRef(value: string): string {
  const normalized = value.trim();
  if (!/^stash@\{\d+\}$/u.test(normalized)) throw gitCoreError('ASTRAGIT_GIT_STASH_REF_INVALID', `Invalid stash reference: ${normalized}`);
  return normalized;
}

/** 解析 `git status --porcelain` 输出，提供设计书要求的新增/修改/删除/冲突等只读状态分类。 */
export function parseGitPorcelainStatus(porcelain: string): Pick<GitStatusSummary, 'clean' | 'changedFiles' | 'conflictFiles' | 'fileStatuses'> {
  const fileStatuses = parseGitPorcelainEntries(porcelain);
  const changedFiles = fileStatuses.map((item) => item.path);
  const conflictFiles = fileStatuses.filter((item) => item.category === 'conflict').map((item) => item.path);
  return {
    clean: changedFiles.length === 0,
    changedFiles,
    conflictFiles,
    fileStatuses,
  };
}

function parseGitPorcelainEntries(porcelain: string): GitFileStatus[] {
  if (!porcelain.includes('\0')) {
    return porcelain
      .split(/\r?\n/u)
      .filter((line) => line.length >= 3)
      .map(parseGitPorcelainLine);
  }
  const records = porcelain.split('\0');
  const statuses: GitFileStatus[] = [];
  for (let index = 0; index < records.length; index += 1) {
    const record = records[index] ?? '';
    if (record.length < 3) continue;
    const indexStatus = record[0] ?? ' ';
    const workingTreeStatus = record[1] ?? ' ';
    const path = record.slice(3);
    const renamed = indexStatus === 'R' || indexStatus === 'C' || workingTreeStatus === 'R' || workingTreeStatus === 'C';
    const originalPath = renamed ? records[++index] : undefined;
    statuses.push({
      path,
      ...(originalPath ? { originalPath } : {}),
      indexStatus,
      workingTreeStatus,
      category: classifyGitFileStatus(indexStatus, workingTreeStatus),
    });
  }
  return statuses;
}

function parseGitPorcelainLine(line: string): GitFileStatus {
  const indexStatus = line[0] ?? ' ';
  const workingTreeStatus = line[1] ?? ' ';
  const rawPath = line.slice(3);
  const [originalPath, renamedPath] = rawPath.split(' -> ');
  const path = renamedPath ?? originalPath;
  return {
    path,
    ...(renamedPath ? { originalPath } : {}),
    indexStatus,
    workingTreeStatus,
    category: classifyGitFileStatus(indexStatus, workingTreeStatus),
  };
}

function classifyGitFileStatus(indexStatus: string, workingTreeStatus: string): GitFileStatusCategory {
  const code = `${indexStatus}${workingTreeStatus}`;
  if (indexStatus === '?' && workingTreeStatus === '?') return 'untracked';
  if (['DD', 'AU', 'UD', 'UA', 'DU', 'AA', 'UU'].includes(code) || indexStatus === 'U' || workingTreeStatus === 'U') return 'conflict';
  if (indexStatus === 'R' || workingTreeStatus === 'R') return 'renamed';
  if (indexStatus === 'A' || workingTreeStatus === 'A') return 'added';
  if (indexStatus === 'D' || workingTreeStatus === 'D') return 'deleted';
  if (indexStatus === 'M' || workingTreeStatus === 'M') return 'modified';
  return 'other';
}

async function readGitStdout(cwd: string, args: string[], env?: NodeJS.ProcessEnv): Promise<string> {
  return (await readGitRawStdout(cwd, args, env)).trim();
}

async function readGitRawStdout(cwd: string, args: string[], env?: NodeJS.ProcessEnv): Promise<string> {
  try {
    return (await execFileAsync(gitReadExecutable(args, env), args, { cwd, env, timeout: 30_000, maxBuffer: 20 * 1024 * 1024 })).stdout;
  } catch {
    return '';
  }
}

function parseRecentCommits(stdout: string): GitRecentCommit[] {
  return splitLines(stdout)
    .map((line) => {
      const [hash = '', shortHash = '', subject = '', author = '', authoredAt = '', parents = ''] = line.split('\x1f');
      return { hash, shortHash, subject, author, authoredAt, parentHashes: parents.trim() ? parents.trim().split(/\s+/u) : [] };
    })
    .filter((commit) => commit.hash.length > 0);
}

function emptyGitStatus(): GitStatusSummary {
  return {
    isRepository: false,
    branch: '',
    clean: true,
    changedFiles: [],
    conflictFiles: [],
    fileStatuses: [],
    remoteBranches: [],
    recentCommits: [],
  };
}

/** 只读获取当前工作区 diff；不执行 add、commit、checkout、stash 等写操作。 */
export async function getGitDiff(cwd: string): Promise<GitDiffSummary> {
  return (await readWorkspaceGitDiffs(cwd, parseGitPorcelainStatus, fileHistoryRuntime()))?.diff
    ?? { isRepository: false, files: [], diffText: '', fileDiffs: [] };
}

/** 基于只读 diff 构造 patch 导出负载；不执行任何 Git 写操作。 */
export function buildGitPatchExport(diff: GitDiffSummary, createdAt = new Date().toISOString()): GitPatchExport {
  if (diff.unavailableReason) throw gitCoreError('ASTRAGIT_GIT_DIFF_INCOMPLETE', '差异未完整读取，不能导出补丁。请缩小到所需文件并重新读取，或使用外部 Git 工具导出。');
  const targets = new Set<string>();
  const stagesByPath = new Map<string, NonNullable<GitFileDiff['stage']>>();
  for (const file of diff.fileDiffs) {
    const target = file.newPath || file.oldPath;
    const mixed = targets.has(target) || (file.stage && [file.oldPath, file.newPath].filter(Boolean).some(path => stagesByPath.has(path) && stagesByPath.get(path) !== file.stage));
    if (mixed) throw gitCoreError('ASTRAGIT_GIT_DIFF_MIXED_STAGES', '同一文件包含不同暂存阶段的差异，不能直接拼接导出。请在补丁导出中明确选择已暂存、未暂存或工作区范围。');
    targets.add(target);
    if (file.stage) for (const path of [file.oldPath, file.newPath].filter(Boolean)) stagesByPath.set(path, file.stage);
  }
  const timestamp = createdAt.replace(/[^0-9A-Za-z]/g, '-');
  return {
    fileName: `astragit-diff-${timestamp}.patch`,
    mimeType: 'text/x-patch',
    patchText: diff.diffText,
    files: diff.files,
    createdAt,
  };
}

function splitLines(value: string): string[] {
  return value ? value.split('\n').filter(Boolean) : [];
}

/** 拆分 Git 原始路径记录，仅丢弃结尾的空记录，不裁剪文件名。 */
function splitNullRecords(value: string): string[] {
  return value.split('\0').filter(Boolean);
}

/** 按差异语义解析可预览的两端；仅返回文件授权和固定对象，不读取二进制到补丁中。 */
export async function getGitFilePreviewSources(
  cwd: string,
  input: {
    /** 仓库相对路径。 */
    path: string;
    /** 工作区、索引或提交比较范围。 */
    stage?: 'combined' | 'staged' | 'unstaged';
    /** 历史提交或贮藏。 */
    commitHash?: string;
    /** 指定比较基线。 */
    comparisonRef?: string;
    /** 比较右侧是否使用工作区。 */
    comparisonMode?: 'current' | 'working-tree';
    /** 已确认的任务分支两端。 */
    revisions?: [string, string];
    allowSpecial?: boolean;
    stashUntracked?: boolean;
  },
): Promise<Array<{ name: string; label: string; root?: string; path?: string; blob?: string; inline?: string; missing?: boolean; mode?: string; reason?: string }>> {
  /** 路径沿用工作区校验，Git 管理目录不作为用户文件开放。 */
  const path = requireSafeWorkspacePath(input.path);
  if (path.split('/').includes('.git')) throw new Error('不能预览 Git 管理目录。');
  /** 将引用固定为提交，空仓库允许没有 HEAD。 */
  const head = await readGitStdout(cwd, ['rev-parse', '--verify', 'HEAD']);
  /** 两端分别为提交、索引或工作区；null 表示不存在。 */
  let before: string | null = head || null;
  let after = 'worktree';
  /** 贮藏第三父提交保存未跟踪文件，独立于普通提交树。 */
  let untrackedTree: string | null = null;
  if (input.revisions) {
    before = await resolveCommit(cwd, input.revisions[0]);
    after = await resolveCommit(cwd, input.revisions[1]);
  } else if (input.commitHash) {
    after = await resolveCommit(cwd, input.commitHash);
    before = (await readGitStdout(cwd, ['rev-parse', '--verify', `${after}^1`])) || null;
    if (input.stashUntracked || /^stash@\{\d+\}$/u.test(input.commitHash)) untrackedTree = (await readGitStdout(cwd, ['rev-parse', '--verify', `${after}^3`])) || null;
  } else if (input.comparisonRef) {
    before = await resolveCommit(cwd, input.comparisonRef);
    after = input.comparisonMode === 'working-tree' ? 'worktree' : head;
  } else if (input.stage === 'staged') after = 'index';
  else if (input.stage === 'unstaged') before = 'index';
  /** 名称状态用于还原重命名前路径，不需要加载任何文件正文。 */
  const args =
    after === 'index'
      ? ['diff', '--cached', ...(before ? [before] : [])]
      : after === 'worktree'
        ? ['diff', ...(before && before !== 'index' ? [before] : [])]
        : before
          ? ['diff', before, after]
          : ['diff-tree', '--root', '--no-commit-id', '-r', after];
  /** 禁止外部差异驱动，路径记录使用零字节分隔。 */
  const entries = (await runGit(cwd, [...args, '--no-ext-diff', '--find-renames', '--name-status', '-z', '--'])).stdout.split('\0');
  /** 默认同名读取；新增和删除由对象或文件的存在性判定。 */
  let oldPath = path;
  let newPath = path;
  for (let index = 0; index < entries.length - 1;) {
    /** 重命名和复制记录包含两个路径。 */
    const status = entries[index++];
    const left = entries[index++];
    const right = /^[RC]/u.test(status) ? entries[index++] : left;
    if (left === path || right === path) {
      oldPath = left;
      newPath = right;
      break;
    }
  }
  /** 使用 Git 树记录获取对象，拒绝符号链接和子模块作为普通文件解码。 */
  async function side(revision: string | null, name: string, prefix: string, fallback?: string | null) {
    const label = `${prefix} · ${revision === 'worktree' ? '工作区' : revision === 'index' ? '暂存区' : (revision?.slice(0, 12) ?? '不存在')}`;
    if (!revision) return { name, label, missing: true, reason: '此版本中不存在该文件。' };
    if (revision === 'worktree') return { name, label, root: cwd, path: resolve(cwd, requireSafeWorkspacePath(name)) };
    const output = revision === 'index' ? (await runGit(cwd, ['ls-files', '--stage', '-z', '--', `:(literal)${name}`])).stdout : (await runGit(cwd, ['ls-tree', '-z', revision, '--', `:(literal)${name}`])).stdout;
    const entry = output.split('\0').find((item) => item.slice(item.indexOf('\t') + 1) === name);
    const match = entry?.match(input.allowSpecial ? /^(100[0-7]{3}|120000|160000) (?:(?:blob|commit) )?([a-f0-9]{40,64})(?: 0)?\t/u : /^(100[0-7]{3}) (?:blob )?([a-f0-9]{40,64})(?: 0)?\t/u);
    if (!match && !entry && fallback) return side(fallback, name, prefix);
    if (match?.[1] === '160000') return { name, label, mode: '160000', inline: `Subproject commit ${match[2]}\n` };
    return match ? { name, label, root: cwd, blob: match[2], mode: match[1] } : { name, label, missing: !entry, reason: entry ? '符号链接、冲突索引或子模块不能作为普通文件预览。' : '此版本中不存在该文件。' };
  }
  return Promise.all([side(before, oldPath, '变更前'), side(after, newPath, '变更后', untrackedTree)]);
}
