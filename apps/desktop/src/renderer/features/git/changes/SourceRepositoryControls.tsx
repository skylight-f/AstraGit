import { useState } from 'react';
import type { DashboardClient, ProjectGitAction, ProjectGitRepositoryWorkbenchItem } from '../../../api/apiClient.js';
import type { BusyState, ExecutionOutcome } from '../workbench/gitWorkbenchTypes.js';
import { BranchSwitcher, CheckoutRevisionDialog, NewBranchDialog } from '../repository/GitRepositoryControls.js';
import { ProjectGitDiffWindow } from '../diff/ProjectGitDiffViewer.js';
import { ModalPortal } from '../../../ui/ModalPortal.js';
import { MotionPresence } from '../../../ui/MotionPresence.js';

/** 与 Zeus 源码工具窗口共用仓库级联菜单及操作对话框，宿主使用 AstraGit API。 */
export function SourceRepositoryControls(props: {
  projectId: string; client: DashboardClient; zh: boolean;
  repositories: ProjectGitRepositoryWorkbenchItem[]; repository: ProjectGitRepositoryWorkbenchItem | null;
  busy: BusyState; locked: boolean;
  onSelectRepository(id: string): void;
  onExecute(repository: ProjectGitRepositoryWorkbenchItem, action: ProjectGitAction, label: string): Promise<ExecutionOutcome>;
}) {
  const { zh, repository, repositories } = props;
  const [dialog, setDialog] = useState<'branch' | 'revision' | null>(null);
  const [baseRef, setBaseRef] = useState('');
  const [preview, setPreview] = useState<{ repositoryId: string; filePath: string; comparisonRef?: string; comparisonMode?: 'current' | 'working-tree' } | null>(null);
  const busy = props.busy ?? (props.locked && repository ? { repositoryId: repository.id, action: 'commit' as const } : null);
  const execute: typeof props.onExecute = async (target, action, label) => {
    return props.onExecute(target, action, label);
  };
  if (!repository) return null;
  return <>
    <div className="source-git-repository-actions">
      <BranchSwitcher cascadeRepositories zh={zh} repositories={repositories} selectedRepository={repository} busy={busy} onSelectRepository={props.onSelectRepository} onExecute={execute}
        onOpenDiff={(target, filePath, options) => setPreview({ repositoryId: target.id, filePath, ...options })}
        onOpenNewBranch={ref => { setBaseRef(ref ?? ''); setDialog('branch'); }} onOpenRevision={() => setDialog('revision')} />
    </div>
    <MotionPresence>
      {dialog === 'branch' ? <NewBranchDialog open zh={zh} repositories={repositories} selectedRepository={repository} baseRef={baseRef} busy={busy} onClose={() => setDialog(null)} onExecute={execute} /> : null}
      {dialog === 'revision' ? <CheckoutRevisionDialog open zh={zh} repositories={repositories} selectedRepository={repository} busy={busy} onClose={() => setDialog(null)} onExecute={execute} /> : null}
    </MotionPresence>
    {preview ? <ModalPortal role="dialog" aria-label={zh ? '分支差异' : 'Branch diff'} rootClassName="gitapp-diff-root" onDismiss={() => setPreview(null)}><div className="gitapp-diff-dialog" data-modal-surface="dialog"><header><strong>{preview.comparisonRef}</strong><button type="button" onClick={() => setPreview(null)}>{zh ? '关闭' : 'Close'}</button></header><ProjectGitDiffWindow client={props.client} projectId={props.projectId} {...preview} stage="combined" language={zh ? 'zh-CN' : 'en-US'} appearance="system" /></div></ModalPortal> : null}
  </>;
}
