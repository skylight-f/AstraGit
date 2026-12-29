import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';

type PaneUnit = '%' | 'px';
interface PaneDrag {
  pointerId: number;
  coordinate: number;
  value: number;
  preferred: number;
  size: number;
}

function preferenceKey(name: string, unit: PaneUnit) {
  return unit === 'px' ? `astragit.git.panes.v2.${name}.px` : `astragit.git.panes.v1.${name}`;
}

export function readGitPanePreference(name: string, initial: number, unit: PaneUnit = '%') {
  try {
    const saved = localStorage.getItem(preferenceKey(name, unit));
    if (saved?.trim() && Number.isFinite(Number(saved))) return Number(saved);
  } catch {
    /* 使用默认尺寸。 */
  }
  return initial;
}

function saveGitPanePreference(name: string, size: number, unit: PaneUnit) {
  try {
    localStorage.setItem(preferenceKey(name, unit), String(size));
  } catch {
    /* 偏好存储不可用时继续允许拖拽。 */
  }
}

export function closedWorkspaceWidth(dock: HTMLElement) {
  const growth = parseFloat(getComputedStyle(dock).getPropertyValue('--base-review-window-growth')) || 0;
  return dock.clientWidth - growth;
}

// Measure a workspace column against the same width with the review dock closed.
function workspacePaneReferenceWidth(container: HTMLElement) {
  const workspace = container.closest<HTMLElement>('.gitapp-shell');
  const dock = workspace?.closest<HTMLElement>('.gitapp-content-layout');
  const width = container.getBoundingClientRect().width;
  return workspace && dock && width ? width + closedWorkspaceWidth(dock) - workspace.getBoundingClientRect().width : width;
}

const sidebarSizes = {
  navigation: { initial: 240, min: 140, trailingMin: 240 },
  files: { initial: 300, min: 120, trailingMin: 240 },
  'source-sidebar': { initial: 320, min: 270, trailingMin: 280 },
  'stash-files': { initial: 280, min: 160, trailingMin: 240 },
};

export function GitSidebarSeparator(props: { name: keyof typeof sidebarSizes; label: string }) {
  return <GitPaneSeparator {...props} {...sidebarSizes[props.name]} unit="px" />;
}

export function GitPaneSeparator(props: { name: string; label: string; axis?: 'x' | 'y'; unit?: PaneUnit; initial: number; min?: number; max?: number; target?: string; trailingMin?: number }) {
  const element = useRef<HTMLDivElement>(null);
  const value = useRef(props.initial);
  const preferred = useRef(props.initial);
  const [displayedValue, setDisplayedValue] = useState(props.initial);
  const [availableWidth, setAvailableWidth] = useState(props.initial);
  const start = useRef<PaneDrag | null>(null);
  const axis = props.axis ?? 'x';
  const unit = props.unit ?? '%';
  const fixedWidth = unit === 'px';
  const minimum = props.min ?? 15;
  const maximum = fixedWidth ? Math.max(minimum, availableWidth, displayedValue) : props.max ?? 65;
  const reviewDivider = props.name === 'review-main';
  const container = () => (props.target ? element.current?.closest<HTMLElement>(props.target) : element.current?.parentElement);
  const property = `--base-git-${props.name}`;
  // The outer grid also needs the nested file list width to keep the preview reachable.
  const widthOwner = (host: HTMLElement) => host.closest<HTMLElement>('.project-git-browser-layout') ?? host;
  const paint = (size: number) => {
    const host = container();
    if (!host) return;
    if (!props.trailingMin) {
      host.style.setProperty(property, reviewDivider ? String(size / 100) : `${size}${unit}`);
      return;
    }
    const owner = fixedWidth ? widthOwner(host) : host;
    if (fixedWidth) owner.style.setProperty(property, `${size}px`);
    const dock = host.closest<HTMLElement>('.gitapp-content-layout');
    const reviewRoom = `--base-review-room-${props.name}`;
    const rect = host.getBoundingClientRect();
    if (!rect.width || !dock) {
      dock?.style.removeProperty(reviewRoom);
      return;
    }
    const intended = fixedWidth ? size : workspacePaneReferenceWidth(host) * size / 100;
    if (!fixedWidth) {
      const remaining = Math.min(props.trailingMin, rect.width / 2);
      host.style.setProperty(property, `${Math.min(intended, rect.width - remaining)}px`);
    }
    const offset = rect.left - dock.getBoundingClientRect().left + (owner === host ? 0 : owner.scrollLeft);
    const separatorWidth = element.current?.offsetWidth ?? 8;
    dock.style.setProperty(reviewRoom, `${offset + intended + props.trailingMin + separatorWidth}px`);
  };
  const apply = (next: number, save = false, preservePreference = false) => {
    const limit = fixedWidth && start.current ? Math.max(maximum, start.current.value) : maximum;
    const bounded = fixedWidth && preservePreference ? next : Math.min(limit, next);
    value.current = Math.max(minimum, fixedWidth ? Math.round(bounded) : bounded);
    if (!preservePreference) preferred.current = value.current;
    paint(value.current);
    setDisplayedValue(value.current);
    if (save) saveGitPanePreference(props.name, preferred.current, unit);
  };
  useLayoutEffect(() => {
    const host = container();
    if (!host) return;
    const owner = fixedWidth ? widthOwner(host) : host;
    if (owner !== host) host.style.removeProperty(property);
    const saved = readGitPanePreference(props.name, NaN, unit);
    preferred.current = Number.isFinite(saved) && (!fixedWidth || saved > 0) ? saved : props.initial;
    let legacyPercent = fixedWidth && !(saved > 0) ? readGitPanePreference(props.name, NaN) : NaN;
    apply(preferred.current, false, true);
    const trailingMin = props.trailingMin;
    if (!trailingMin) return;
    const dock = host.closest<HTMLElement>('.gitapp-content-layout');
    const measure = () => {
      if (fixedWidth && host.clientWidth > 0) {
        setAvailableWidth(host.clientWidth - trailingMin - (element.current?.offsetWidth ?? 8));
        // A hidden view has no reference width. Migrate its ratio once it becomes visible.
        if (legacyPercent > 0 && legacyPercent <= 100) {
          preferred.current = Math.max(minimum, Math.round(workspacePaneReferenceWidth(host) * legacyPercent / 100));
          legacyPercent = NaN;
          apply(preferred.current, true, true);
          return;
        }
      }
      paint(value.current);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    if (dock) observer.observe(dock);
    return () => {
      observer.disconnect();
      dock?.style.removeProperty(`--base-review-room-${props.name}`);
      if (fixedWidth) {
        if (start.current && value.current !== start.current.value) saveGitPanePreference(props.name, value.current, unit);
        start.current = null;
        owner.style.removeProperty(property);
      }
    };
  }, [props.name, props.initial, props.target, props.trailingMin, unit]);
  useLayoutEffect(() => {
    if (!fixedWidth) apply(preferred.current, false, true);
  }, [fixedWidth, minimum, maximum]);
  const pointerValue = (event: PointerEvent<HTMLDivElement>, drag: PaneDrag) => {
    const delta = (axis === 'x' ? event.clientX : event.clientY) - drag.coordinate;
    return drag.value + (fixedWidth ? delta : delta / Math.max(1, drag.size) * 100);
  };
  const end = (event: PointerEvent<HTMLDivElement>) => {
    const drag = start.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    // The release can arrive before the last pointermove, especially on a quick drag.
    if (event.type === 'pointerup') apply(pointerValue(event, drag));
    start.current = null;
    element.current?.removeAttribute('data-dragging');
    if (element.current?.hasPointerCapture(drag.pointerId)) element.current.releasePointerCapture(drag.pointerId);
    // A click, or a drag back to its starting point, must not replace a saved
    // preference with the temporary size imposed by a smaller window.
    if (Math.abs(value.current - drag.value) < 0.0001) {
      preferred.current = drag.preferred;
      apply(drag.preferred, false, true);
    } else {
      apply(value.current, true);
    }
  };
  const cancel = (event?: PointerEvent<HTMLDivElement>) => {
    if (!start.current || (event && event.pointerId !== start.current.pointerId)) return;
    const { pointerId, preferred: previous } = start.current;
    start.current = null;
    element.current?.removeAttribute('data-dragging');
    if (element.current?.hasPointerCapture(pointerId)) element.current.releasePointerCapture(pointerId);
    preferred.current = previous;
    apply(previous, false, true);
  };
  const reset = () => {
    if (start.current) cancel();
    // Reset the preference itself; a small window only limits its current display.
    preferred.current = props.initial;
    apply(props.initial, true, true);
  };
  return (
    <div
      ref={element}
      className={`git-pane-separator pane-divider is-${axis} git-separator-${props.name}`}
      role="separator"
      tabIndex={0}
      aria-label={props.label}
      aria-orientation={axis === 'x' ? 'vertical' : 'horizontal'}
      aria-valuemin={minimum}
      aria-valuemax={maximum}
      aria-valuenow={displayedValue}
      aria-valuetext={`${Math.round(displayedValue)}${fixedWidth ? ' px' : '%'}`}
      aria-disabled={minimum === maximum || undefined}
      title={`${props.label} · 双击恢复默认`}
      onDoubleClick={reset}
      onPointerDown={(event) => {
        if (event.button !== 0 || start.current) return;
        const host = container();
        if (!host || minimum === maximum) return;
        const bounds = host.getBoundingClientRect();
        if (bounds.width <= 0 || bounds.height <= 0) return;
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        element.current?.setAttribute('data-dragging', 'true');
        const size = reviewDivider ? closedWorkspaceWidth(host) : !fixedWidth && props.trailingMin ? workspacePaneReferenceWidth(host) : axis === 'x' ? bounds.width : bounds.height;
        start.current = { pointerId: event.pointerId, coordinate: axis === 'x' ? event.clientX : event.clientY, value: value.current, preferred: preferred.current, size };
      }}
      onPointerMove={(event) => {
        if (!start.current || event.pointerId !== start.current.pointerId) return;
        apply(pointerValue(event, start.current));
      }}
      onPointerUp={end}
      onPointerCancel={cancel}
      onLostPointerCapture={end}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && start.current) {
          event.preventDefault();
          event.stopPropagation();
          cancel();
          return;
        }
        if (start.current) return;
        const previous = axis === 'x' ? 'ArrowLeft' : 'ArrowUp';
        const next = axis === 'x' ? 'ArrowRight' : 'ArrowDown';
        if (event.key === previous || event.key === next) {
          event.preventDefault();
          const step = fixedWidth ? 8 : 2;
          apply(value.current + (event.key === previous ? -step : step), true);
        } else if (event.key === 'Home' || event.key === 'Enter') {
          event.preventDefault();
          reset();
        }
      }}
    />
  );
}
