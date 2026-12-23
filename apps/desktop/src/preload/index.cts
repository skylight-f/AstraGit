import { contextBridge, ipcRenderer } from 'electron';
import type { DesktopMenuCommand, DesktopMenuSection, DesktopMenuState, HomebrewUpdateIndicatorState } from '@astragit/shared';

const bootstrap = {
  getBootstrap: () => ipcRenderer.invoke('astragit:get-bootstrap') as Promise<{ baseUrl: string; apiToken: string; language: 'zh-CN' | 'en-US'; customTitlebar?: boolean; development?: boolean; platform?: string } | null>,
  chooseDirectory: () => ipcRenderer.invoke('astragit:choose-directory') as Promise<string | null>,
};

// getBootstrap 通过 IPC 异步获取；preload 同步导出包装器供渲染层首屏使用。
contextBridge.exposeInMainWorld('astraGit', {
  getBootstrap: bootstrap.getBootstrap,
  chooseDirectory: bootstrap.chooseDirectory,
  openSettingsWindow: (section?: string) => ipcRenderer.invoke('astragit:settings-window-open', section) as Promise<void>,
  setPreference: (key: string, value: string) => ipcRenderer.send('astragit:preference-set', key, value),
  onPreferenceChanged: (listener: (key: string, value: string) => void) => {
    const callback = (_event: Electron.IpcRendererEvent, key: string, value: string) => listener(key, value);
    ipcRenderer.on('astragit:preference-changed', callback);
    return () => ipcRenderer.removeListener('astragit:preference-changed', callback);
  },
  notifyModelsChanged: () => ipcRenderer.send('astragit:models-changed'),
  onModelsChanged: (listener: () => void) => {
    const callback = () => listener();
    ipcRenderer.on('astragit:models-changed', callback);
    return () => ipcRenderer.removeListener('astragit:models-changed', callback);
  },
  onSettingsSection: (listener: (section: string) => void) => {
    const callback = (_event: Electron.IpcRendererEvent, section: string) => listener(section);
    ipcRenderer.on('astragit:settings-section', callback);
    return () => ipcRenderer.removeListener('astragit:settings-section', callback);
  },
  setReviewWindowWidth: (width: number) => ipcRenderer.invoke('astragit:review-window-width', width) as Promise<number>,
  choosePatchFile: () => ipcRenderer.invoke('astragit:patch-file-read'),
  savePatchFile: (request: { data: string; sha256: string; suggestedName: string }) => ipcRenderer.invoke('astragit:patch-file-save', request),
  saveSourceArchive: (request: unknown) => ipcRenderer.invoke('astragit:archive-file-save', request),
  cancelSourceArchive: (id: string) => ipcRenderer.invoke('astragit:archive-file-cancel', id),
  performFileAction: (request: { projectId: string; repositoryId: string; path: string; intent: 'open' | 'reveal' | 'edit-ignore-rule' }) => ipcRenderer.invoke('astragit:file-action', request),
  rendererReady: () => ipcRenderer.invoke('astragit:renderer-ready'),
  openUpdates: (language: 'zh-CN' | 'en-US') => ipcRenderer.invoke('astragit:update-open', language),
  performUpdateAction: (action: 'check' | 'prepare' | 'restart', language: 'zh-CN' | 'en-US') => ipcRenderer.invoke('astragit:update-action', action, language),
  getUpdateIndicator: () => ipcRenderer.invoke('astragit:update-indicator-get'),
  ...(process.platform === 'darwin' || process.platform === 'win32' ? {
    setDesktopMenuState: (state: DesktopMenuState) => ipcRenderer.invoke('astragit:desktop-menu-state', state) as Promise<void>,
    onDesktopMenuCommand: (listener: (command: DesktopMenuCommand) => void) => {
      const callback = (_event: Electron.IpcRendererEvent, command: DesktopMenuCommand) => listener(command);
      ipcRenderer.on('astragit:desktop-menu-command', callback);
      return () => ipcRenderer.removeListener('astragit:desktop-menu-command', callback);
    },
  } : {}),
  ...(process.platform === 'win32' ? {
    openDesktopMenu: (section: DesktopMenuSection, x: number, y: number) => ipcRenderer.invoke('astragit:desktop-menu-popup', section, x, y) as Promise<void>,
  } : {}),
  onUpdateIndicator: (listener: (state: HomebrewUpdateIndicatorState) => void) => {
    const callback = (_event: Electron.IpcRendererEvent, state: HomebrewUpdateIndicatorState) => listener(state);
    ipcRenderer.on('astragit:update-indicator', callback);
    return () => ipcRenderer.removeListener('astragit:update-indicator', callback);
  },
});
