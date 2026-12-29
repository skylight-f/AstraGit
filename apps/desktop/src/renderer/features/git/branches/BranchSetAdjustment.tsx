import { Button } from '../../../ui/Button.js';
import { Select } from '../../../ui/FormControls.js';
import { branchOptions, choiceValue, resolveBranchChoice } from './branchSetChoices.js';
import type { SwitchEdit, SwitchRow } from './branchSetPlan.js';
import type { BranchBase } from './branchSets.js';

/** Source selection preserves the target name. Changing the target instead
 * makes a one-off override of a saved set. Neither choice runs Git writes. */
export function BranchSetAdjustment({ row, zh, base, canFollow, expanded, disabled, expectedSha, onChange }: {
  row: SwitchRow;
  zh: boolean;
  base?: BranchBase;
  canFollow: boolean;
  expanded: boolean;
  disabled: boolean;
  expectedSha?: string;
  onChange: (edit: SwitchEdit) => void;
}) {
  const { repository, target: { ref }, existing, errorCode } = row;
  if (!repository) return null;
  const missing = errorCode === 'ASTRAGIT_GIT_BRANCH_NOT_FOUND' && !base;
  const invalidBase = errorCode === 'ASTRAGIT_GIT_SWITCH_REMOTE_MISSING' || errorCode === 'ASTRAGIT_GIT_SWITCH_BASE_MISSING' ||
    errorCode === 'ASTRAGIT_GIT_REF_NOT_FOUND';
  const source = !existing && ref.kind === 'branch' && (missing || base && (invalidBase || expanded && !row.error));
  if (!source && !existing && !expanded) return null;

  const sources = source && ref.kind === 'branch' ? branchOptions(repository, zh, { mode: 'base', targetName: ref.name, extra: [base] })
    .filter(item => item.ref.kind !== 'branch' || item.ref.name !== ref.name) : [];
  const targets = expanded ? branchOptions(repository, zh, { mode: 'target', parent: canFollow, excludeTarget: ref }) : [];
  const reuse = zh ? '确认使用已有分支' : 'Use existing branch';
  const targetLabel = zh ? '更换目标分支' : 'Change target';
  const baseLabel = missing ? (zh ? '补建分支' : 'Create missing branch') : (zh ? '更换起点' : 'Change source');
  const selected = base && sources.some(item => item.value === choiceValue(base)) ? choiceValue(base) : '';
  const upstream = existing?.upstreamRef?.replace(/^refs\/(remotes|heads)\//u, '');
  return <tr className="git-set-adjustment"><td colSpan={4}>
    {existing && <div>
      <div>
        <strong>{zh ? '已有分支' : 'Existing branch'} · <code title={existing.targetSha}>{existing.targetSha.slice(0, 10)}</code></strong>
        <small>{upstream ? (zh ? '上游 ' : 'Upstream ') + upstream : (zh ? '未设置上游' : 'No upstream')}
          {existing.unchanged && (zh ? ' · 已签出' : ' · Checked out')}</small>
        {expectedSha && <small data-tone={expectedSha === existing.targetSha ? '' : 'warning'} title={expectedSha}>
          {zh ? '上次计划的起点 ' : 'Previously reviewed commit '}{expectedSha.slice(0, 10)}
          {expectedSha !== existing.targetSha && (zh ? ' · 提交不同，请仔细核对' : ' · Different commit. Review carefully.')}
        </small>}
        {base?.kind === 'remote' && existing.upstreamRef !== 'refs/remotes/' + base.name &&
          <small data-tone="warning">{zh ? '上游与所选远程分支不同。使用已有分支会保留原跟踪关系。' : 'Upstream differs. Reusing preserves the existing tracking settings.'}</small>}
      </div>
      <Button size="compact" disabled={disabled} aria-label={repository.name + ' ' + reuse} onClick={() => onChange({ kind: 'reuse' })}>{reuse}</Button>
    </div>}
    {source && <div>
      <div><strong>{baseLabel}</strong>
        <small>{zh ? '选择本地起点，或签出并跟踪已抓取的远程分支。' : 'Start locally or track a previously fetched remote branch.'}</small>
      </div>
      <Select density="compact" searchable disabled={disabled} ariaLabel={repository.name + ' ' + baseLabel} value={selected}
        options={[{ value: '', label: zh ? '选择起点…' : 'Choose source…', disabled: true }, ...sources]}
        onChange={value => {
          const choice = sources.find(item => item.value === value)?.ref;
          if (choice && choice.kind !== 'parent') onChange({ kind: 'source', base: choice });
        }} />
    </div>}
    {expanded && <div>
      <div><strong>{targetLabel}</strong>
        <small>{zh ? '更换后将重新预检，不会立即切换。' : 'Changing the target reruns checks before switching.'}</small>
      </div>
      <Select density="compact" searchable disabled={disabled} ariaLabel={repository.name + ' ' + targetLabel} value=""
        options={[{ value: '', label: zh ? '选择其他目标…' : 'Choose another target…', disabled: true }, ...targets]}
        onChange={value => {
          const selected = targets.find(item => item.value === value && !item.disabled);
          const choice = selected && resolveBranchChoice(repository, selected.ref);
          if (choice) onChange({ kind: 'target', ...choice });
        }} />
    </div>}
  </td></tr>;
}
