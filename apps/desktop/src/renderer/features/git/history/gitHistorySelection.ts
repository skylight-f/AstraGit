import type { ProjectGitCommitDetail } from '../../../api/apiClient.js';
import type { GitDiffPreview } from '../diff/gitDiffFeedback.js';

interface CommitFileChange {
  commit: ProjectGitCommitDetail['commit'];
  diff: GitDiffPreview;
}

interface SelectedCommitFile {
  stats: ProjectGitCommitDetail['files'][number];
  changes: CommitFileChange[];
}

function addCommitFiles(files: Map<string, SelectedCommitFile>, detail: ProjectGitCommitDetail) {
  const { diff } = detail;
  const patches = new Map(diff.fileDiffs.map(file => [file.newPath || file.oldPath, file]));
  for (const stats of detail.files) {
    const patch = patches.get(stats.path);
    const change: CommitFileChange = {
      commit: detail.commit,
      diff: {
        files: [stats.path],
        fileDiffs: patch ? [patch] : [],
        comparisonParent: diff.comparisonParent,
        unavailableReason: diff.unavailableReason,
        readError: diff.readError,
      },
    };
    const file = files.get(stats.path);
    if (file) {
      file.stats.additions += stats.additions;
      file.stats.deletions += stats.deletions;
      if (file.stats.originalPath !== stats.originalPath) delete file.stats.originalPath;
      file.changes.push(change);
    } else {
      files.set(stats.path, { stats: { ...stats }, changes: [change] });
    }
  }
}

/** Keep each patch with its commit because its line numbers refer to that commit's parent. */
export async function loadGitHistorySelection(
  hashes: string[],
  loadCommit: (hash: string) => Promise<ProjectGitCommitDetail>,
  signal: AbortSignal,
) {
  const filesByPath = new Map<string, SelectedCommitFile>();
  const batchSize = 4;
  for (let offset = 0; offset < hashes.length; offset += batchSize) {
    signal.throwIfAborted();
    const batch = await Promise.all(hashes.slice(offset, offset + batchSize).map(loadCommit));
    signal.throwIfAborted();
    for (const detail of batch) addCommitFiles(filesByPath, detail);
  }
  const entries = [...filesByPath.values()];
  return {
    files: entries.map(entry => entry.stats),
    fileDiffs: entries.flatMap(entry => entry.changes[0]?.diff.fileDiffs ?? []),
    filesByPath,
  };
}
