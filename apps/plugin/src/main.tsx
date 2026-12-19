import { createRoot } from 'react-dom/client';
import { App } from '../../desktop/src/renderer/app/App.js';
import { createDashboardClientLike } from '../../desktop/src/renderer/api/clientBootstrap.js';
import { connect, installPreferences } from './bridge.js';
import '../../desktop/src/renderer/styles/styles.css';
import '../../desktop/src/renderer/ui/primitives.css';
import '../../desktop/src/renderer/styles/theme.css';
import './plugin.css';

function initialize(event: MessageEvent) {
  if (event.source !== window.parent || event.data?.type !== 'astra.git.init' || event.data.version !== 2 || !event.ports[0]) return;
  window.removeEventListener('message', initialize);
  const port = event.ports[0];
  const { request, requestViaHost } = connect(port);
  installPreferences(port, event.data.preferences);
  window.astraGit = {
    onDesktopMenuCommand: listener => {
      const shortcut = (key: KeyboardEvent) => {
        if (!(key.metaKey || key.ctrlKey) || key.altKey || key.shiftKey || key.key !== ',' || key.defaultPrevented) return;
        key.preventDefault();
        listener('settings');
      };
      window.addEventListener('keydown', shortcut);
      return () => window.removeEventListener('keydown', shortcut);
    },
    openGitLink: url => request('link.open', url),
    choosePatchFile: () => request('patch.read'),
    savePatchFile: value => request('patch.save', value),
    saveSourceArchive: value => request('archive.save', value),
    cancelSourceArchive: id => request('archive.cancel', id),
    performFileAction: value => request('file.action', value),
  };
  window.addEventListener('keydown', event => {
    if ((event.metaKey || event.ctrlKey) && event.key === '2' && !event.altKey && !event.shiftKey && !document.querySelector('[aria-modal="true"],dialog[open]')) {
      event.preventDefault();
      port.postMessage({ type: 'minimize' });
    }
  });
  const client = createDashboardClientLike({ baseUrl: '', apiToken: '', requestViaHost });
  const language = event.data.language === 'zh-CN' ? 'zh-CN' : 'en-US';
  port.postMessage({ type: 'ready', nonce: event.data.nonce });
  createRoot(document.getElementById('root')!).render(<App embedded onHostSettings={() => port.postMessage({ type: 'model-settings' })} client={client} language={language} />);
}
window.addEventListener('message', initialize);
