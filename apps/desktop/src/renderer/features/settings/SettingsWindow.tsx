import { useEffect, useState } from 'react';
import appIcon from '../../../../build/icon.png';
import type { DashboardClient } from '../../api/apiClient.js';
import { ApplicationUpdateDialog } from '../updates/ApplicationUpdateDialog.js';
import { useApplicationUpdates } from '../updates/useApplicationUpdates.js';
import { MotionPresence } from '../../ui/MotionPresence.js';
import { Settings, type SettingsSection } from './Settings.js';
import {
  AUTO_FETCH_PREFERENCE_KEY,
  LANGUAGE_PREFERENCE_KEY,
  parseLanguagePreference,
  readAutoFetchPreference,
  readLanguagePreference,
  resolveApplicationLanguage,
  saveAutoFetchPreference,
  saveLanguagePreference,
  type AppLanguage,
  type LanguagePreference,
} from './applicationPreferences.js';
import './settingsWindow.css';

const sections: readonly SettingsSection[] = ['general', 'models', 'usage', 'updates'];

export function SettingsWindow(props: {
  client: DashboardClient;
  systemLanguage: AppLanguage;
  initialSection: SettingsSection;
  platform?: string;
}) {
  const mac = props.platform === 'darwin';
  const [languagePreference, setLanguagePreference] = useState(readLanguagePreference);
  const language = resolveApplicationLanguage(languagePreference, props.systemLanguage);
  const zh = language === 'zh-CN';
  const [autoFetchEnabled, setAutoFetchEnabled] = useState(readAutoFetchPreference);
  const [section, setSection] = useState(props.initialSection);
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const update = useApplicationUpdates(language, false);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = zh ? '设置 — AstraGit' : 'Settings — AstraGit';
  }, [language, zh]);

  useEffect(() => window.astraGit?.onPreferenceChanged?.((key, value) => {
    if (key === LANGUAGE_PREFERENCE_KEY) setLanguagePreference(parseLanguagePreference(value));
    else if (key === AUTO_FETCH_PREFERENCE_KEY) setAutoFetchEnabled(value !== 'false');
  }), []);

  useEffect(() => window.astraGit?.onSettingsSection?.(value => {
    if (sections.includes(value)) setSection(value);
  }), []);

  const changeLanguage = (value: LanguagePreference) => {
    saveLanguagePreference(value);
    setLanguagePreference(value);
    window.astraGit?.setPreference?.(LANGUAGE_PREFERENCE_KEY, value);
  };

  const changeAutoFetch = (enabled: boolean) => {
    saveAutoFetchPreference(enabled);
    setAutoFetchEnabled(enabled);
    window.astraGit?.setPreference?.(AUTO_FETCH_PREFERENCE_KEY, String(enabled));
  };

  const modelSettingsChanged = () => window.astraGit?.notifyModelsChanged?.();

  return <div className={`gitapp-settings-window macos-ai-app zeus-shell theme-system${mac ? ' is-macos' : ' is-windows'}`}>
    <header className="gitapp-settings-window-titlebar">
      {mac
        ? <strong className="gitapp-settings-window-brand">AstraGit</strong>
        : <img className="gitapp-settings-window-icon" src={appIcon} alt="" aria-hidden="true" draggable={false} />}
      <span className="gitapp-settings-window-title">{zh ? '设置' : 'Settings'}</span>
    </header>
    <Settings
      client={props.client}
      language={language}
      languagePreference={languagePreference}
      onLanguageChange={changeLanguage}
      autoFetchEnabled={autoFetchEnabled}
      onAutoFetchChange={changeAutoFetch}
      onModelsChanged={modelSettingsChanged}
      section={section}
      onSectionChange={setSection}
      update={update}
      updateDisabled={false}
      onInspectUpdate={() => setUpdateDialogOpen(true)}
    />
    <MotionPresence>
      {updateDialogOpen ? <ApplicationUpdateDialog zh={zh} update={update} disabled={false} onDismiss={() => setUpdateDialogOpen(false)} /> : null}
    </MotionPresence>
  </div>;
}
