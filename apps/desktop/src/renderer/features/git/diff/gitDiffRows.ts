import type { GitDiffHunk, GitDiffLine } from '../../../api/apiClient.js';

export interface InlineDiffChange {
  before: string;
  changed: string;
  after: string;
}

export interface DiffCell {
  /** Stable index in the native hunk, including metadata rows. */
  lineIndex?: number;
  content: string;
  number: number | null;
  kind: GitDiffLine['type'] | 'empty';
  highlight?: InlineDiffChange;
}

export interface AlignedDiffRow {
  left: DiffCell;
  right: DiffCell;
}

const emptyCell = (): DiffCell => ({ content: '', number: null, kind: 'empty' });

/** 沿用 Zeus 的连续变更块配对方式；补位不参与文件行号或原文。 */
export function alignedDiffRows(hunk: GitDiffHunk): AlignedDiffRow[] {
  const rows: AlignedDiffRow[] = [];
  for (let index = 0; index < hunk.lines.length;) {
    const line = hunk.lines[index]!;
    if (line.type === 'addition' || line.type === 'deletion') {
      const deleted: number[] = [];
      const added: number[] = [];
      while (index < hunk.lines.length && (hunk.lines[index]!.type === 'addition' || hunk.lines[index]!.type === 'deletion')) {
        (hunk.lines[index]!.type === 'deletion' ? deleted : added).push(index++);
      }
      for (let offset = 0; offset < Math.max(deleted.length, added.length); offset++) {
        const oldIndex = deleted[offset], newIndex = added[offset];
        const oldLine = oldIndex === undefined ? undefined : hunk.lines[oldIndex];
        const newLine = newIndex === undefined ? undefined : hunk.lines[newIndex];
        const left: DiffCell = oldLine ? { lineIndex: oldIndex, content: oldLine.content, number: oldLine.oldLineNumber, kind: 'deletion' } : emptyCell();
        const right: DiffCell = newLine ? { lineIndex: newIndex, content: newLine.content, number: newLine.newLineNumber, kind: 'addition' } : emptyCell();
        if (oldLine && newLine && oldLine.content !== newLine.content) {
          const change = replacementHighlight(oldLine.content, newLine.content);
          left.highlight = change.left;
          right.highlight = change.right;
        }
        rows.push({ left, right });
      }
    } else {
      rows.push({
        left: { lineIndex: index, content: line.content, number: line.oldLineNumber, kind: line.type },
        right: { lineIndex: index, content: line.content, number: line.newLineNumber, kind: line.type },
      });
      index++;
    }
  }
  return rows;
}

/** Keyboard navigation follows the visible row order, including paired replacements. */
export function diffLineOrder(hunks: GitDiffHunk[], aligned?: AlignedDiffRow[][]): string[] {
  const order: string[] = [];
  hunks.forEach((hunk, index) => {
    const rows = aligned?.[index];
    if (rows) {
      for (const { left, right } of rows) {
        if (left.kind === 'deletion') order.push(`${index}:${left.lineIndex}`);
        if (right.kind === 'addition') order.push(`${index}:${right.lineIndex}`);
      }
    } else {
      hunk.lines.forEach((line, lineIndex) => {
        if (line.type === 'deletion' || line.type === 'addition') order.push(`${index}:${lineIndex}`);
      });
    }
  });
  return order;
}

function splitsCodePoint(text: string, index: number): boolean {
  const high = text.charCodeAt(index - 1), low = text.charCodeAt(index);
  return high >= 0xd800 && high <= 0xdbff && low >= 0xdc00 && low <= 0xdfff;
}

/** Scan the original strings, moving either boundary back out of a surrogate pair. */
export function replacementHighlight(original: string, modified: string): { left: InlineDiffChange; right: InlineDiffChange } {
  const limit = Math.min(original.length, modified.length);
  let start = 0;
  while (start < limit && original.charCodeAt(start) === modified.charCodeAt(start)) start++;
  if (splitsCodePoint(original, start) || splitsCodePoint(modified, start)) start--;
  let end = 0;
  while (end < limit - start && original.charCodeAt(original.length - 1 - end) === modified.charCodeAt(modified.length - 1 - end)) end++;
  if (splitsCodePoint(original, original.length - end) || splitsCodePoint(modified, modified.length - end)) end--;
  const parts = (text: string): InlineDiffChange => ({
    before: text.slice(0, start),
    changed: text.slice(start, text.length - end),
    after: text.slice(text.length - end),
  });
  return { left: parts(original), right: parts(modified) };
}
