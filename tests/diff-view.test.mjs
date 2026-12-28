import assert from 'node:assert/strict';
import test from 'node:test';
import { alignedDiffRows, diffLineOrder, replacementHighlight } from '../apps/desktop/src/renderer/features/git/diff/gitDiffRows.ts';
import { gitDiffFileVersions, gitUnstagedDiffPreview } from '../apps/desktop/src/renderer/features/git/diff/gitDiffFeedback.ts';
import { loadGitHistorySelection } from '../apps/desktop/src/renderer/features/git/history/gitHistorySelection.ts';

test('selected history includes files from every commit and preserves each patch and comparison parent', async () => {
  const sharedPath = 'src/route.ts';
  const rename = { oldPath: 'src/old-route.ts', newPath: sharedPath, changeType: 'renamed' };
  const edit = { oldPath: sharedPath, newPath: sharedPath, changeType: 'modified' };
  const removed = { oldPath: 'legacy.ts', newPath: '', changeType: 'deleted' };
  const edits = { path: sharedPath, additions: 3, deletions: 1 };
  const details = {
    newest: { commit: { hash: 'newest' }, files: [edits], diff: { fileDiffs: [edit] } },
    merge: {
      commit: { hash: 'merge' },
      files: [{ path: sharedPath, originalPath: rename.oldPath, additions: 1, deletions: 0 }, { path: 'legacy.ts', additions: 0, deletions: 8 }],
      diff: { fileDiffs: [rename, removed], comparisonParent: 'merge-parent' },
    },
    oldest: {
      commit: { hash: 'oldest' },
      files: [{ path: 'only-in-oldest.ts', additions: 405, deletions: 0 }],
      diff: { fileDiffs: [], unavailableReason: 'too_large' },
    },
  };
  const selection = await loadGitHistorySelection(['newest', 'merge', 'oldest'], async (hash) => details[hash], new AbortController().signal);
  assert.deepEqual(selection.files, [
    { path: sharedPath, additions: 4, deletions: 1 },
    { path: 'legacy.ts', additions: 0, deletions: 8 },
    { path: 'only-in-oldest.ts', additions: 405, deletions: 0 },
  ]);
  assert.equal(edits.additions, 3);
  const versions = selection.filesByPath.get(sharedPath).changes;
  assert.deepEqual(versions.map(change => change.commit.hash), ['newest', 'merge']);
  assert.equal(versions[0].diff.fileDiffs[0], edit);
  assert.equal(versions[1].diff.fileDiffs[0], rename);
  assert.equal(versions[1].diff.comparisonParent, 'merge-parent');
  assert.equal(selection.filesByPath.get('legacy.ts').changes[0].diff.fileDiffs[0], removed);
  assert.equal(selection.filesByPath.get('only-in-oldest.ts').changes[0].diff.unavailableReason, 'too_large');
});

test('cancelling a history selection prevents later batches from loading', async () => {
  const controller = new AbortController();
  const started = [];
  const result = loadGitHistorySelection(['a', 'b', 'c', 'd', 'e'], async (hash) => {
    started.push(hash);
    if (hash === 'd') controller.abort();
    return { commit: { hash }, files: [], diff: { fileDiffs: [] } };
  }, controller.signal);
  await assert.rejects(result, { name: 'AbortError' });
  assert.deepEqual(started, ['a', 'b', 'c', 'd']);
});

test('the unstaged preview lists untracked additions alongside tracked changes and excludes staged versions', () => {
  const staged = { oldPath: 'original', newPath: 'renamed', changeType: 'renamed', stage: 'staged' };
  const modified = { oldPath: 'renamed', newPath: 'renamed', changeType: 'modified' };
  const added = { oldPath: 'original', newPath: 'original', changeType: 'added', stage: 'untracked' };
  const unstagedDiff = { files: ['renamed'], fileDiffs: [modified] };
  const preview = gitUnstagedDiffPreview({ unstagedDiff, diff: { fileDiffs: [staged, { ...modified, stage: 'unstaged' }, added] } });
  assert.deepEqual(preview.files, ['renamed', 'original']);
  assert.deepEqual(preview.fileDiffs, [modified, added]);
  assert.equal(gitDiffFileVersions({ ...preview, files: ['original'] }, 'unstaged').file, added);
});

test('aligned replacements retain original content and authoritative line numbers with unequal block lengths', () => {
  const hunk = { lines: [
    { type: 'context', content: '  unchanged', oldLineNumber: 112, newLineNumber: 212 },
    { type: 'deletion', content: '<view enabled="false">', oldLineNumber: 113, newLineNumber: null },
    { type: 'deletion', content: '  removed extra row', oldLineNumber: 114, newLineNumber: null },
    { type: 'addition', content: '<view enabled="true">', oldLineNumber: null, newLineNumber: 213 },
    { type: 'context', content: '', oldLineNumber: 115, newLineNumber: 214 },
    { type: 'addition', content: 'x'.repeat(1000), oldLineNumber: null, newLineNumber: 215 },
    { type: 'metadata', content: '\\ No newline at end of file', oldLineNumber: null, newLineNumber: null },
  ] };
  const before = JSON.stringify(hunk);
  const rows = alignedDiffRows(hunk);
  assert.deepEqual(diffLineOrder([hunk], [rows]), ['0:1', '0:3', '0:2', '0:5']);
  assert.deepEqual(diffLineOrder([hunk]), ['0:1', '0:2', '0:3', '0:5']);
  for (const side of ['left', 'right']) {
    const number = side === 'left' ? 'oldLineNumber' : 'newLineNumber';
    assert.deepEqual(rows.map(row => row[side]).filter(cell => cell.number !== null).map(cell => [cell.number, cell.content]), hunk.lines.filter(line => line[number] !== null).map(line => [line[number], line.content]));
  }
  assert.equal(rows[1].left.number, 113);
  assert.equal(rows[1].right.number, 213, 'replacement lines share one display row');
  assert.equal(rows[2].right.kind, 'empty');
  assert.equal(rows[2].right.number, null, 'alignment placeholders are not source lines');
  assert.equal(rows[3].right.kind, 'context', 'a source blank line remains context');
  assert.equal(rows[4].right.content.length, 1000, 'long lines must remain complete');
  assert.equal(rows.at(-1).left.kind, 'metadata');
  assert.equal(JSON.stringify(hunk), before, 'view conversion does not mutate the patch used for staging');
});

test('inline highlights preserve Unicode, whitespace and literal source text', () => {
  // Cover both a shared high surrogate and a shared low surrogate.
  for (const right of ['😁', '\u{1FA00}']) {
    const result = replacementHighlight('字😀b', '字' + right + 'b');
    assert.deepEqual(result.left, { before: '字', changed: '😀', after: 'b' });
    assert.deepEqual(result.right, { before: '字', changed: right, after: 'b' });
  }
  for (const [original, modified] of [
    ['  const label = "😀旧值";\t', '  const label = "😁新值";\t'],
    ['<view hidden="true">', '<view hidden="false">'],
    ['', 'inserted'],
    ['deleted', ''],
    ['same', 'same'],
    ['abc', 'abXYZc'],
  ]) {
    const change = replacementHighlight(original, modified);
    assert.equal(change.left.before + change.left.changed + change.left.after, original);
    assert.equal(change.right.before + change.right.changed + change.right.after, modified);
    for (const part of [...Object.values(change.left), ...Object.values(change.right)]) assert.equal(part.isWellFormed(), true);
  }
  const change = replacementHighlight('const count = 1;', 'const count = 2;');
  assert.equal(change.left.changed, '1');
  assert.equal(change.right.changed, '2');
});
