import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { MagnifyingGlass } from '@phosphor-icons/react/dist/csr/MagnifyingGlass';
import { FolderOpen } from '@phosphor-icons/react/dist/csr/FolderOpen';
import { projectAddress, type ProjectRecord } from '../../api/apiClient.js';
import { searchWorkspace } from './workspaceSearchState.js';

export function WorkspaceSearch(props: {
  projects: readonly ProjectRecord[];
  activeProjectId?: string;
  zh: boolean;
  mac: boolean;
  disabled: boolean;
  onOpenProject: (projectId: string) => Promise<void>;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(0);
  const [error, setError] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const root = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);
  const selectionInFlight = useRef(false);
  const listId = useId();
  const results = useMemo(() => searchWorkspace(props.projects, query), [props.projects, query]);
  const currentIndex = Math.min(selected, Math.max(0, results.length - 1));
  const label = props.zh ? '搜索项目' : 'Search projects';
  useEffect(() => { setQuery(''); setSelected(0); setError(false); }, [props.activeProjectId]);
  useEffect(() => { if (props.disabled) setOpen(false); }, [props.disabled]);
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.key.toLowerCase() !== 'k' || props.disabled || document.querySelector('[aria-modal="true"]')) return;
      event.preventDefault(); input.current?.focus(); input.current?.select(); setOpen(true);
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [props.disabled]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false); };
    const blur = () => setOpen(false);
    document.addEventListener('pointerdown', outside);
    window.addEventListener('blur', blur);
    return () => { document.removeEventListener('pointerdown', outside); window.removeEventListener('blur', blur); };
  }, [open]);
  useEffect(() => {
    if (open) root.current?.querySelector<HTMLElement>(`[data-search-index="${currentIndex}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, currentIndex, results]);
  async function choose(project: ProjectRecord) {
    if (props.disabled || selectionInFlight.current) return;
    selectionInFlight.current = true;
    setSelecting(true); setError(false);
    try { await props.onOpenProject(project.id); setOpen(false); input.current?.blur(); }
    catch { setError(true); }
    finally { selectionInFlight.current = false; setSelecting(false); }
  }
  return <div className="gitapp-global-search" ref={root} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <MagnifyingGlass size={16} aria-hidden="true" />
    <input ref={input} type="search" role="combobox" aria-label={label} placeholder={`${label}…`} value={query} disabled={props.disabled} readOnly={selecting} aria-expanded={open} aria-controls={listId} aria-autocomplete="list" aria-activedescendant={open && results.length ? `${listId}-${currentIndex}` : undefined} autoComplete="off" spellCheck={false}
      onFocus={() => { setError(false); setOpen(true); }} onChange={event => { setQuery(event.target.value); setSelected(0); setError(false); setOpen(true); }} onKeyDown={event => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); setOpen(true); setSelected(results.length ? (currentIndex + (event.key === 'ArrowDown' ? 1 : results.length - 1)) % results.length : 0); }
        else if (event.key === 'Enter' && open && results[currentIndex]) { event.preventDefault(); void choose(results[currentIndex]!); }
        else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setOpen(false); input.current?.blur(); }
      }} />
    <kbd aria-hidden="true">{props.mac ? '⌘ K' : 'Ctrl K'}</kbd>
    {open ? <div className="gitapp-search-popover">
      <div id={listId} role="listbox" aria-label={label} aria-busy={selecting}>
        {results.map((project, index) => (
          <div id={`${listId}-${index}`} key={project.id} role="option" aria-selected={index === currentIndex} data-search-index={index} onPointerDown={event => event.preventDefault()} onClick={() => void choose(project)}>
            <FolderOpen aria-hidden="true" />
            <span>
              <strong title={project.name}>{project.name}</strong>
              <small title={projectAddress(project)}>{projectAddress(project)}</small>
            </span>
          </div>
        ))}
      </div>
      <div className="gitapp-search-status" role="status">{selecting ? (props.zh ? '正在打开项目…' : 'Opening project…') : !results.length && !error ? (props.zh ? '没有匹配的项目。' : 'No matching projects.') : ''}</div>
      {error ? <div className="gitapp-search-status" role="alert">{props.zh ? '无法打开项目，请重试。' : 'Could not open the project. Try again.'}</div> : null}
    </div> : null}
  </div>;
}
