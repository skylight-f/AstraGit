import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { StackIcon } from '@phosphor-icons/react/dist/csr/Stack';
import { ArrowUUpLeftIcon } from '@phosphor-icons/react/dist/csr/ArrowUUpLeft';
import { CaretDownIcon } from '@phosphor-icons/react/dist/csr/CaretDown';
import { CheckIcon } from '@phosphor-icons/react/dist/csr/Check';
import { PlusIcon } from '@phosphor-icons/react/dist/csr/Plus';
import { SlidersHorizontalIcon } from '@phosphor-icons/react/dist/csr/SlidersHorizontal';
import { WarningCircleIcon } from '@phosphor-icons/react/dist/csr/WarningCircle';
import { MenuSurface } from '../../../ui/MenuSurface.js';
import { MotionPresence } from '../../../ui/MotionPresence.js';
import { BranchSetEditor, editReviewedSelection, type EditorRequest } from './BranchSetEditor.js';
import { BranchSetManager } from './BranchSetManager.js';
import { BranchSetSwitch, type SwitchRuntime } from './BranchSetSwitch.js';
import { branchSetStorageKey, filterBranchSets, matchBranchSets, parseBranchSetState, saveBranchSet, type BranchSet, type BranchSetState } from './branchSets.js';
import { resumeBranchSwitch, switchToSet, type SwitchRequest } from './branchSetPlan.js';
import './branchSets.css';

type Page = EditorRequest | { type: 'manage'; focusId?: string; stashes?: boolean } | { type: 'switch'; request: SwitchRequest; editor?: EditorRequest };
type MatchState = ReturnType<typeof matchBranchSets>;
export interface BranchSetMenuState extends MatchState {
  state: BranchSetState;
  zh: boolean;
  open: (page: Page) => void;
}
const BranchSetContext = createContext<BranchSetMenuState | null>(null);
export const useBranchSets = () => useContext(BranchSetContext);

function readState(key: string) {
  try {
    const raw = window.localStorage.getItem(key);
    return { raw, state: parseBranchSetState(raw) };
  } catch {
    return { raw: undefined, state: parseBranchSetState(null) };
  }
}

export function BranchSetProvider(props: SwitchRuntime & { children: ReactNode }) {
  const { projectId, repositories, zh } = props;
  const key = branchSetStorageKey(projectId);
  const [data, setData] = useState(() => readState(key));
  const latest = useRef(data);
  const [page, setPage] = useState<Page | null>(null);
  const [dialogId, setDialogId] = useState(0);
  const [error, setError] = useState('');
  const state = data.state;
  const status = useMemo(() => matchBranchSets(state, repositories), [state, repositories]);
  const enabled = repositories.length > 1 || !!state.sets.length || !!state.previous || !!state.stashes.length;
  function reload() {
    const next = readState(key);
    latest.current = next;
    setData(next);
  }
  useEffect(() => {
    const receive = (event: StorageEvent) => {
      if (event.key !== key && event.key !== null) return;
      if (page) setError(zh ? '组合已在其他窗口变更，关闭后将载入新记录。' : 'Sets changed in another window. Close to reload.');
      else reload();
    };
    window.addEventListener('storage', receive);
    return () => window.removeEventListener('storage', receive);
  }, [key, page, zh]);
  function close() { setPage(null); setError(''); reload(); }
  function open(next: Page) {
    setError(latest.current.raw === undefined ? (zh ? '本机分支组合记录无法读取，已暂停写入。' : 'Local branch sets could not be read. Writes are paused.') : '');
    setDialogId(value => value + 1);
    setPage(next);
  }
  function persist(next: BranchSetState) {
    try {
      if (latest.current.raw === undefined || window.localStorage.getItem(key) !== latest.current.raw) {
        setError(zh ? '本地组合数据已变化或无法读取，请关闭弹窗后重新核对。' : 'Saved sets changed or are unreadable. Close and review again.');
        return false;
      }
      const raw = JSON.stringify(next);
      window.localStorage.setItem(key, raw);
      latest.current = { raw, state: next };
      setData(latest.current);
      return true;
    } catch {
      setError(zh ? '无法保存到本机。请检查存储空间和权限，再重试。' : 'Could not save locally. Check storage and permissions.');
      return false;
    }
  }
  const menu = enabled ? { ...status, zh, state, open } : null;
  const save = (set: BranchSet, apply: boolean) => {
    const next = saveBranchSet(state, set, repositories);
    if (!persist(next)) return;
    if (apply) open({ type: 'switch', request: switchToSet(next, set) });
    else close();
  };
  return <BranchSetContext.Provider value={menu}>
    {props.children}
    <MotionPresence>
      {page?.type === 'manage' && menu ? <BranchSetManager key={dialogId} runtime={props} menu={menu} focusId={page.focusId} stashes={page.stashes} error={error} onClose={close} onSave={persist} /> : null}
    </MotionPresence>
    <MotionPresence>
      {page?.type === 'edit' || page?.type === 'create' ? <BranchSetEditor key={dialogId} request={page} zh={zh} repositories={repositories} sets={state.sets} error={error} onClose={close} onSave={save}
        onReview={(request, editor) => open({ type: 'switch', request, editor })} /> : null}
    </MotionPresence>
    <MotionPresence>
      {page?.type === 'switch' ? <BranchSetSwitch key={dialogId}
        runtime={props} request={page.request} state={state} current={status.current?.full ? status.current.set : undefined}
        error={error} onSave={persist} onClose={close} onBack={previous => open({ type: 'switch', request: { ...previous, name: previous.name || (zh ? '切换前的分支' : 'Previous branches'), back: true } })}
        onAdjust={page.editor ? request => open(request === page.request ? page.editor! : editReviewedSelection(page.editor!, request, repositories)) : undefined}
        onEdit={set => open({ type: 'edit', set })} /> : null}
    </MotionPresence>
  </BranchSetContext.Provider>;
}

function matchLabel(item: MatchState['matches'][number], zh: boolean) {
  const count = item.matched + '/' + item.set.targets.length;
  if (item.missing) return (zh ? '失效 ' : 'Invalid ') + count;
  if (!item.full) return (zh ? '匹配 ' : 'Matched ') + count;
  return count;
}

export function BranchSetPicker({ disabled }: { disabled: boolean }) {
  const menu = useBranchSets();
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (!open) return;
    // A command from the native menu can open a dialog without a pointer
    // event outside this menu. Do not leave it above the modal or reopen it.
    if (disabled || anchor.current?.closest('[inert]') || document.querySelector('[aria-modal="true"]')) {
      setOpen(false);
      return;
    }
    const onFocus = (event: FocusEvent) => {
      if (event.target instanceof Element && event.target.closest('[aria-modal="true"]')) setOpen(false);
    };
    document.addEventListener('focusin', onFocus);
    return () => document.removeEventListener('focusin', onFocus);
  }, [open, disabled]);
  if (!menu) return null;
  const { current, zh } = menu;
  const title = zh ? '分支组合' : 'Branch sets';
  const text = current?.set.name ?? (menu.state.sets.length ? (zh ? '未使用分支组合' : 'No active set') : title);
  const warning = menu.state.incomplete ? (zh ? '有未完成的切换' : 'Switch incomplete') : '';
  const label = [title, text === title ? '' : text, current && matchLabel(current, zh), warning].filter(Boolean).join(' · ');
  return <>
    <button className="git-set-trigger" type="button" ref={anchor} title={label} aria-label={label} disabled={disabled}
      aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}
      onKeyDown={event => { if (event.key === 'ArrowDown') { event.preventDefault(); setOpen(true); } }}>
      <StackIcon aria-hidden="true" /><span>{text}</span>
      {warning && <WarningCircleIcon className="git-set-warning" aria-hidden="true" />}
      {current ? <small data-state={current.missing ? 'error' : current.full ? 'matched' : 'partial'}>{matchLabel(current, zh)}</small> : null}
      <CaretDownIcon aria-hidden="true" />
    </button>
    {anchor.current && createPortal(<MotionPresence>
      {open && !disabled ? <MenuSurface className="git-set-menu" anchor={anchor.current} onClose={() => setOpen(false)} aria-label={title}>
        <BranchSetMenuItems menu={menu} close={() => setOpen(false)} />
      </MenuSurface> : null}
    </MotionPresence>, anchor.current.closest('.macos-ai-app') ?? document.body)}
  </>;
}

interface SetMenuEntry {
  key: string;
  label: string;
  icon: ReactNode;
  page: Page;
  detail?: string;
  active?: boolean;
}

function branchSetMenuEntries(menu: BranchSetMenuState) {
  const { state, current, zh } = menu;
  const entries: SetMenuEntry[] = [];
  const action = (key: string, label: string, icon: ReactNode, page: Page, detail?: string) => {
    entries.push({ key, label, icon, page, detail });
  };
  const previous = state.previous;
  const resume = resumeBranchSwitch(state);
  if (resume) action('resume', (zh ? '继续上次切换' : 'Resume switch') + ' · ' + resume.name, <WarningCircleIcon className="git-set-warning" aria-hidden="true" />, { type: 'switch', request: resume });
  if (previous) {
    const back = previous.name ? (zh ? '返回 ' : 'Return to ') + previous.name : (zh ? '返回切换前的分支' : 'Return to previous branches');
    action('back', back, <ArrowUUpLeftIcon aria-hidden="true" />, { type: 'switch', request: { ...previous, name: previous.name || back, back: true } });
  }
  if (current && !current.full) action('compare', zh ? '查看未匹配的仓库…' : 'Review mismatched repositories…',
    <WarningCircleIcon aria-hidden="true" />, { type: 'manage', focusId: current.set.id }, String(current.rows.length - current.matched));
  if (state.stashes.length) action('stashes', zh ? '未恢复的修改…' : 'Saved changes…', <StackIcon aria-hidden="true" />,
    { type: 'manage', stashes: true }, String(state.stashes.length));
  for (const item of filterBranchSets(menu.matches, '')) {
    const active = current?.set.id === item.set.id;
    entries.push({
      key: 'set-' + item.set.id, label: item.set.name, detail: matchLabel(item, zh), active,
      icon: item.missing ? <WarningCircleIcon aria-hidden="true" /> : active && item.full ? <CheckIcon aria-hidden="true" /> : <StackIcon aria-hidden="true" />,
      page: { type: 'switch', request: switchToSet(state, item.set) },
    });
  }
  action('quick', zh ? '多仓切换分支…' : 'Switch branches across repositories…', <StackIcon aria-hidden="true" />, { type: 'edit', quick: true });
  action('create', zh ? '多仓新建分支…' : 'Create branches across repositories…', <PlusIcon aria-hidden="true" />, { type: 'create' });
  action('save', zh ? '保存当前分支组合…' : 'Save current branch set…', <PlusIcon aria-hidden="true" />, { type: 'edit' });
  action('manage', zh ? '管理分支组合…' : 'Manage branch sets…', <SlidersHorizontalIcon aria-hidden="true" />, { type: 'manage' });
  return entries;
}

function BranchSetMenuItems({ menu, close }: { menu: BranchSetMenuState; close: () => void }) {
  return <div className="git-set-items">
    <strong>{menu.zh ? '分支组合' : 'Branch sets'}</strong>
    {branchSetMenuEntries(menu).map(entry =>
      <button key={entry.key} type="button" role="menuitem" data-active={entry.active}
        onClick={() => { close(); menu.open(entry.page); }}>
        {entry.icon}<span title={entry.label}>{entry.label}</span>{entry.detail && <small>{entry.detail}</small>}
      </button>)}
  </div>;
}

