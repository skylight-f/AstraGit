import type { Readable, Writable } from 'node:stream';
import type { GitArchiveInput } from '@astragit/git-core';
import type { GitCommitSelectionMode } from './gitCommitSelectionContext.js';
import type { GitCodeReviewInput } from '@astragit/git-core';

export const sshFramePrefix = 'AstraGit workbench 1 ';
const maximumFrameBytes = 100 * 1024 * 1024;

export type SshWorkbenchCall =
  | { kind: 'http'; method: string; url: string; body?: unknown }
  | { kind: 'archive'; repositoryId: string; input: GitArchiveInput }
  | { kind: 'file'; repositoryId: string; path: string; intent: 'open' | 'reveal' | 'edit-ignore-rule' }
  | { kind: 'commit_context' | 'commit_fingerprint'; repositoryId: string; relativePath?: string; paths?: string[]; mode: GitCommitSelectionMode }
  | { kind: 'review_scope' | 'review_context'; input: GitCodeReviewInput };

export interface SshWorkbenchResponse {
  status: number;
  contentType?: string;
  body: string;
}

export type SshWorkbenchReply =
  | { type: 'hello' | 'ready' | 'bundle' }
  | { type: 'failure'; id?: number; error: Record<string, unknown> }
  | { type: 'result'; id: number; value: unknown }
  | { type: 'chunk'; id: number; data: string };

export function sshWorkbenchReadOnly(call: SshWorkbenchCall): boolean {
  return call.kind !== 'http' || ['GET', 'HEAD'].includes(call.method)
    || /\/(?:[a-z-]+-preview|patch-export|line-diff|commit-selection(?:\/push-targets)?)$/u.test(call.url.split('?', 1)[0]);
}

export function writeSshFrame(output: Writable, frame: unknown): Promise<void> {
  // Keep the SSH stream ASCII even when a Windows login shell transcodes its text.
  const payload = JSON.stringify(frame).replace(/[\u007f-\uffff]/g, character => `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`);
  return new Promise((resolve, reject) => {
    output.write(sshFramePrefix + payload + '\n', error => error ? reject(error) : resolve());
  });
}

export async function* readSshFrames(input: Readable): AsyncGenerator<SshWorkbenchReply> {
  let fragments: Buffer[] = [];
  let length = 0;
  for await (const item of input as AsyncIterable<Buffer>) {
    for (let offset = 0; offset < item.length;) {
      const newline = item.indexOf(10, offset);
      const end = newline === -1 ? item.length : newline;
      fragments.push(item.subarray(offset, end));
      length += end - offset;
      if (length > maximumFrameBytes) throw new Error('SSH workbench response exceeds the size limit.');
      if (newline === -1) break;
      const line = Buffer.concat(fragments, length).toString('utf8');
      fragments = [];
      length = 0;
      offset = newline + 1;
      // A login shell may print a banner before the process starts.
      if (line.startsWith(sshFramePrefix)) yield JSON.parse(line.slice(sshFramePrefix.length)) as SshWorkbenchReply;
    }
  }
}

/** Accept only project Git routes. Application settings and account credentials are outside this scope. */
export function sshProjectGitRequest(url: string, projectId: string): boolean {
  const pathname = url.split('?', 1)[0];
  const prefix = `/api/projects/${encodeURIComponent(projectId)}/git/`;
  if (!pathname.startsWith(prefix)) return false;
  const route = pathname.slice(prefix.length);
  if (!/^[\w/%-]+$/u.test(route) || /%(?:2e|2f|5c)/iu.test(route)) return false;
  return ['status', 'diff', 'operations', 'patch', 'workbench', 'commit-selection', 'commit-selection/push-targets'].includes(route)
    || route.startsWith('workbench/');
}
