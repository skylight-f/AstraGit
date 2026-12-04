import { CheckboxField, Select, TextInput } from '../../../ui/FormControls.js';
import { useId, useMemo, type ReactNode } from 'react';
import { splitGitRemoteBranch } from '@astragit/shared';
import type { ProjectGitRepositorySnapshot } from '../../../api/apiClient.js';
import { branchPushTarget, changePushDestination, type PushDestinationDraft } from './pushTarget.js';
import { GitRemoteSignInButton } from './GitRemoteSignInDialog.js';

export function RepositoryPushFields(props: {
  snapshot: ProjectGitRepositorySnapshot;
  draft: PushDestinationDraft;
  selectedBranches: string[];
  selectionSummary?: string;
  onChange: (draft: PushDestinationDraft) => void;
  onSelect?: (branches: string[], checked: boolean) => void;
  onSignIn?: (remote: string, url: string) => void;
  sessionCredentialUrls?: string[];
  zh: boolean;
  disabled: boolean;
  children?: ReactNode;
}) {
  const optionsId = useId();
  const { snapshot, draft, selectedBranches, onSelect, zh } = props;
  // A commit can only publish the branch receiving that commit.
  const branches = onSelect ? snapshot.localBranches : selectedBranches;
  const selected = new Set(selectedBranches);
  const remoteBranches = useMemo(() => {
    const names = new Set<string>();
    for (const ref of snapshot.remoteBranches) {
      const parsed = splitGitRemoteBranch(ref, snapshot.remotes);
      if (parsed?.remote === draft.remote && parsed.branch !== 'HEAD') names.add(parsed.branch);
    }
    return names;
  }, [draft.remote, snapshot.remoteBranches, snapshot.remotes]);
  const pushUrl = snapshot.remoteDetails?.find(item => item.name === draft.remote)?.pushUrl;
  const branchesLabel = zh ? '要推送的分支' : 'Branches to push';
  return <>
    <fieldset disabled={props.disabled} className="project-git-sync-fields">
      {props.children}
      <label>
        <span>{zh ? '推送到仓库' : 'Push to remote'}</span>
        <Select
          ariaLabel={zh ? '推送到仓库' : 'Push to remote'}
          value={draft.remote}
          disabled={props.disabled}
          onChange={value => props.onChange({ ...draft, remote: value })}
          options={snapshot.remotes.map(name => ({ value: name, label: name }))}
        />
      </label>
      {pushUrl && <p className="project-git-remote-url" title={pushUrl}>{pushUrl}</p>}
      {pushUrl ? <GitRemoteSignInButton url={pushUrl} sessionCredentialUrls={props.sessionCredentialUrls} disabled={props.disabled} zh={zh}
        onSignIn={props.onSignIn && (() => props.onSignIn?.(draft.remote, pushUrl))} /> : null}
    </fieldset>
    <fieldset disabled={props.disabled || !draft.remote} className="project-git-sync-options" aria-label={onSelect ? branchesLabel : undefined}>
      {!onSelect ? <legend>{branchesLabel}</legend> : null}
      <div className="project-git-sync-table-scroll">
        <table className="project-git-sync-table">
          <thead><tr>
            {onSelect && <th scope="col">{zh ? '推送' : 'Push'}</th>}
            <th scope="col">{zh ? '本地分支' : 'Local branch'}</th>
            <th scope="col">{zh ? '远程分支' : 'Remote branch'}</th>
            <th scope="col">{zh ? '跟踪' : 'Track'}</th>
          </tr></thead>
          <tbody>{branches.map(branch => {
            const { targetBranch, setUpstream } = branchPushTarget(draft, branch);
            const showTarget = selected.has(branch) || remoteBranches.has(branch) || draft.overrides[JSON.stringify([draft.remote, branch])];
            return <tr key={branch} data-selected={onSelect ? selected.has(branch) : undefined}>
              {onSelect && <td><input type="checkbox" aria-label={(zh ? '推送分支 ' : 'Push branch ') + branch}
                checked={selected.has(branch)} onChange={event => onSelect([branch], event.currentTarget.checked)} /></td>}
              <th scope="row"><div className="project-git-push-branch">
                <span title={branch}>{branch}</span>
                {branch === snapshot.branch && !snapshot.detached && <small>{zh ? '当前' : 'Current'}</small>}
              </div></th>
              <td><TextInput aria-label={(zh ? '远程目标 ' : 'Remote target ') + branch} list={optionsId} value={showTarget ? targetBranch : ''}
                onChange={event => props.onChange(changePushDestination(draft, branch, { targetBranch: event.currentTarget.value, setUpstream }))} /></td>
              <td><input type="checkbox" aria-label={(zh ? '设置跟踪 ' : 'Set upstream ') + branch} checked={setUpstream}
                onChange={event => props.onChange(changePushDestination(draft, branch, { targetBranch, setUpstream: event.currentTarget.checked }))} /></td>
            </tr>;
          })}</tbody>
        </table>
      </div>
      <datalist id={optionsId}>{Array.from(remoteBranches, name => <option key={name} value={name} />)}</datalist>
      {!branches.length && <p>{zh ? '当前仓库没有本地分支。' : 'No local branches in this repository.'}</p>}
      {onSelect ? <div className="project-git-push-branch-actions">
        <CheckboxField checked={branches.length > 0 && branches.every(branch => selected.has(branch))}
          onChange={event => onSelect(branches, event.currentTarget.checked)}>
          {zh ? '全选当前仓库分支' : 'Select all branches in this repository'}
        </CheckboxField>
        {props.selectionSummary ? <small role="status">{props.selectionSummary}</small> : null}
      </div> : null}
    </fieldset>
  </>;
}
