import type { BrowserWindow, Display, Rectangle } from 'electron';
import { randomUUID } from 'node:crypto';
import { readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';

export const mainWindowMinimumSize = { width: 960, height: 640 };

interface MainWindowState {
  bounds: Rectangle;
  mode: 'normal' | 'maximized' | 'fullscreen';
}

export function readMainWindowState(path: string, displayFor: (bounds: Rectangle) => Pick<Display, 'bounds' | 'workArea'>): MainWindowState | undefined {
  try {
    const { bounds, mode } = JSON.parse(readFileSync(path, 'utf8')) as Partial<MainWindowState>;
    if (!bounds || ![bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isSafeInteger)
      || bounds.width <= 0 || bounds.height <= 0
      || (mode !== 'normal' && mode !== 'maximized' && mode !== 'fullscreen')) return undefined;

    const { bounds: displayBounds, workArea } = displayFor(bounds);
    const width = Math.max(mainWindowMinimumSize.width, Math.min(bounds.width, displayBounds.width));
    const height = Math.max(mainWindowMinimumSize.height, Math.min(bounds.height, displayBounds.height));
    const x = Math.max(workArea.x, Math.min(bounds.x, workArea.x + workArea.width - width));
    const y = Math.max(workArea.y, Math.min(bounds.y, workArea.y + workArea.height - height));
    return { bounds: { x, y, width, height }, mode };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') console.warn('[AstraGit] 无法读取主窗口状态', error);
    return undefined;
  }
}

export function saveMainWindowState(path: string, window: BrowserWindow): void {
  const mode = window.isFullScreen() ? 'fullscreen' : window.isMaximized() ? 'maximized' : 'normal';
  const bounds = mode === 'normal' && !window.isMinimized() ? window.getBounds() : window.getNormalBounds();
  const state: MainWindowState = { bounds, mode };
  const temporary = `${path}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temporary, JSON.stringify(state), { flag: 'wx', mode: 0o600, flush: true });
    renameSync(temporary, path);
  } catch (error) {
    console.warn('[AstraGit] 无法保存主窗口状态', error);
    try { rmSync(temporary, { force: true }); } catch { /* The saved state, if any, remains available. */ }
  }
}
