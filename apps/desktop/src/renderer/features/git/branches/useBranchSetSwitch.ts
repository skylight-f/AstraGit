import { useEffect, useRef, useState } from 'react';
import type { DashboardClient, ProjectGitAction, ProjectGitActionResponse, ProjectGitRepositoryWorkbenchItem as Repository } from '../../../api/apiClient.js';
import type { ExecutionOutcome } from '../workbench/gitWorkbenchTypes.js';
import { usePushBatch } from '../repository/usePushBatch.js';
import { currentRef, pendingForTarget, sameRef, type BranchSet, type BranchSetState, type SetStash } from './branchSets.js';
import { destinationRef, planBranchSwitch, refAction, reviewChangeHandling, reviseSwitch, runBranchSwitch, samePlan, startSwitchAttempt, switchError, type ChangeHandling, type SwitchEdit, type SwitchProgress, type SwitchRequest, type SwitchRow } from './branchSetPlan.js';

export interface SwitchRuntime {
  projectId: string;
  client: DashboardClient;
  repositories: Repository[];
  zh: boolean;
  locked: boolean;
  onExecute: (repo: Repository, action: ProjectGitAction, label: string) => Promise<{ outcome: ExecutionOutcome; error?: unknown; response?: ProjectGitActionResponse }>;
  onRefresh: () => void;
}
export interface SwitchProps {
  runtime: SwitchRuntime;
  request: SwitchRequest;
  current?: BranchSet;
  state: BranchSetState;
  onSave: (state: BranchSetState) => boolean;
}
type Phase = 'checking' | 'ready' | 'switching' | 'done' | 'failed' | 'restoring';

export function useBranchSetSwitch(props: SwitchProps) {
  const { runtime, state, onSave } = props;
  const [request, setRequest] = useState(props.request);
  const { projectId, client, zh, onExecute, onRefresh } = runtime;
  const [phase, setPhase] = useState<Phase>('checking');
  const [rows, setRows] = useState<SwitchRow[]>([]);
  const [results, setResults] = useState(new Map<string, SwitchProgress>());
  const [message, setMessage] = useState('');
  const [strategy, chooseStrategy] = useState<ChangeHandling | 'stop'>('stash');
  const [overrides, setOverrides] = useState(new Map<string, ChangeHandling>());
  const [handlingReset, setHandlingReset] = useState(false);
  const [changed, setChanged] = useState(!!request.resume);
  const [restoreNotice, setRestoreNotice] = useState('');
  const [workingPath, setWorkingPath] = useState('');
  const active = useRef(true);
  const [attempt] = useState(() => startSwitchAttempt(props.current, request.resume ? state : undefined));
  const batch = usePushBatch(id => client.cancelProjectGitAction(projectId, id), reason => setMessage(switchError(reason, zh)));
  const locked = phase === 'switching' || phase === 'restoring';
  const failed = rows.some(row => !row.preview);
  const changes = rows.filter(row => row.preview && !row.preview.unchanged);
  const dirty = changes.filter(row => row.preview!.changedFiles.length);
  const inspecting = useRef<AbortController | null>(null);
  const runtimeRef = useRef(runtime);
  runtimeRef.current = runtime;

  function setStrategy(value: string) {
    if (value !== 'carry' && value !== 'stash' && value !== 'stop') return;
    chooseStrategy(value);
    setOverrides(new Map());
    setHandlingReset(false);
  }
  function setOverride(path: string, value: string) {
    const next = new Map(overrides);
    if (value === 'stash' || value === 'carry') next.set(path, value);
    else next.delete(path);
    setOverrides(next);
    setHandlingReset(false);
  }

  function revise(row: SwitchRow, edit: SwitchEdit) {
    if (phase !== 'ready' || runtime.locked || !rows.includes(row)) return false;
    const next = reviseSwitch(request, row, edit, attempt.completed);
    if (next === request) return false;
    if (row.target.path === attempt.pendingCreation?.path && edit.kind === 'target') attempt.pendingCreation = undefined;
    setPhase('checking');
    setRequest(next);
    return true;
  }

  async function inspect(signal: AbortSignal) {
    return planBranchSwitch(request, runtimeRef.current.repositories, (repo, action) =>
      client.previewRepositoryGitBranchSwitch(projectId, repo.id, action, signal), zh, attempt.completed);
  }
  function showPlan(plan: SwitchRow[]) {
    const handling = reviewChangeHandling(rows, plan, strategy, overrides);
    chooseStrategy(handling.strategy);
    setOverrides(handling.overrides);
    setHandlingReset(handling.reset);
    setRows(plan);
    setPhase('ready');
  }
  async function check() {
    inspecting.current?.abort();
    const controller = new AbortController();
    inspecting.current = controller;
    setPhase('checking');
    setMessage('');
    setResults(new Map());
    const plan = await inspect(controller.signal);
    if (controller.signal.aborted) return;
    showPlan(plan);
  }
  useEffect(() => {
    active.current = true;
    void check();
    return () => { active.current = false; inspecting.current?.abort(); };
  }, [request]);

  const pending = rows.flatMap(row => {
    if (!row.preview || !row.repository || !row.preview.unchanged && results.get(row.target.path)?.status !== 'done') return [];
    const ref = destinationRef(row);
    if (!ref) return [];
    return pendingForTarget(state.stashes, row.target.path, ref, request.setId, request.restoreHash)
      .map(stash => ({ stash, dirty: !!row.preview?.unchanged && !!row.preview.changedFiles.length }));
  });
  function report(path: string, status: SwitchProgress['status'], text: string) {
    if (status === 'running') setWorkingPath(path);
    setResults(previous => new Map(previous).set(path, { status, message: text }));
  }

  async function apply() {
    if (phase !== 'ready' || failed || runtime.locked || !rows.length || dirty.length && strategy === 'stop') return;
    await batch.run(async run => {
      setPhase('switching');
      setMessage('');
      const controller = new AbortController();
      inspecting.current = controller;
      let complete = false;
      try {
        // Recheck *all* rows before the first write, then let git-core verify
        // each fingerprint under the repository's own mutation gate.
        const fresh = await inspect(controller.signal);
        if (!active.current || run.stopped()) return;
        if (!samePlan(rows, fresh)) {
          showPlan(fresh);
          setMessage(zh ? '仓库状态已改变。本次未执行，请重新核对预览。' : 'Repositories changed. Nothing was run. Review the updated preview.');
          return;
        }
        complete = await runBranchSwitch(request, fresh, state, attempt, {
          zh, strategy, overrides, save: onSave, report, stopped: () => !active.current || run.stopped(),
          execute: (repo, action) => run.execute(repo.id, () => onExecute(repo, action, zh ? '切换分支组合' : 'Switch branch set')),
        });
      } catch (reason) {
        setMessage(switchError(reason, zh));
      } finally {
        setChanged(attempt.origin.targets.length > 0);
        setWorkingPath('');
        setPhase(value => value === 'ready' ? value : complete ? 'done' : 'failed');
        if (run.stopped()) setMessage(zh ? '已终止。请核对已执行的仓库。' : 'Stopped. Review the repositories already processed.');
        if (active.current) onRefresh();
      }
    });
  }

  async function restore(stash: SetStash) {
    if (locked || runtime.locked) return;
    const priorPhase = phase;
    await batch.run(async run => {
      setPhase('restoring');
      setWorkingPath(stash.path);
      setRestoreNotice('');
      try {
        const snapshot = await client.loadProjectGitWorkbench(projectId);
        const repo = snapshot.repositories.find(item => item.relativePath === stash.path);
        const entry = repo?.snapshot.stashes.find(item => item.hash === stash.hash);
        if (!repo || !entry || !sameRef(stash.ref, currentRef(repo))) {
          setRestoreNotice(zh ? '仓库、分支或贮藏已变化，请查看该仓库的贮藏列表。' : 'Repository, branch or stash changed. Review the stash list.');
          return;
        }
        if (!active.current || run.stopped()) return;
        const controller = new AbortController();
        inspecting.current = controller;
        const preview = await client.previewRepositoryGitBranchSwitch(projectId, repo.id, refAction(stash.ref), controller.signal);
        if (!preview.unchanged || preview.changedFiles.length) {
          setRestoreNotice(zh ? '当前分支已发生变化或有未提交修改。请先处理，再恢复。' : 'Branch changed or has local edits. Review them before restoring.');
          return;
        }
        if (!active.current || run.stopped()) return;
        const result = await run.execute(repo.id, () => onExecute(repo, {
          type: 'apply_stash', stashRef: entry.ref, expectedStashHash: stash.hash, expectedSwitchFingerprint: preview.fingerprint, pop: false,
        }, zh ? '恢复组合修改' : 'Restore saved changes'));
        if (result.outcome === 'completed') {
          const saved = onSave({ ...state, stashes: state.stashes.filter(value => value !== stash) });
          setRestoreNotice(saved ? (zh ? '已恢复修改，原贮藏仍保留在贮藏列表中。' : 'Changes restored. The original stash is retained.')
            : (zh ? '已恢复修改，但未能清除提醒。请勿重复恢复。' : 'Changes restored, but the reminder could not be cleared. Do not apply again.'));
        } else setRestoreNotice(result.error ? switchError(result.error, zh) : zh ? '恢复未完成，请核对冲突。原贮藏已保留。' : 'Check conflicts. The original stash is retained.');
      } catch (reason) {
        setRestoreNotice(switchError(reason, zh));
      } finally {
        setWorkingPath('');
        setPhase(priorPhase);
        if (active.current) onRefresh();
      }
    });
  }
  return { request, revise, pendingCreation: attempt.pendingCreation, phase, rows, changes, dirty, failed, results, pending, strategy, setStrategy, overrides, setOverride, handlingReset, message, restoreNotice, changed, workingPath, completed: attempt.completed,
    locked, stopping: batch.stopping, stop: () => { inspecting.current?.abort(); return batch.stop(); }, check, apply, restore };
}
