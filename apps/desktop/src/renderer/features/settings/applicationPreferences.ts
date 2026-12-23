export type AppLanguage = 'zh-CN' | 'en-US';
export type LanguagePreference = AppLanguage | 'system';
export const LANGUAGE_PREFERENCE_KEY = 'astragit.language.v1';
export const AUTO_FETCH_PREFERENCE_KEY = 'astragit.git.auto-fetch.v1';

export function readAutoFetchPreference(): boolean {
  try { return localStorage.getItem(AUTO_FETCH_PREFERENCE_KEY) !== 'false'; }
  catch { return true; }
}

export function saveAutoFetchPreference(enabled: boolean): void {
  localStorage.setItem(AUTO_FETCH_PREFERENCE_KEY, String(enabled));
}

export function parseLanguagePreference(value: string | null): LanguagePreference {
  return value === 'zh-CN' || value === 'en-US' ? value : 'system';
}

export function readLanguagePreference(): LanguagePreference {
  try { return parseLanguagePreference(localStorage.getItem(LANGUAGE_PREFERENCE_KEY)); }
  catch { return 'system'; }
}

export function saveLanguagePreference(value: LanguagePreference): void {
  localStorage.setItem(LANGUAGE_PREFERENCE_KEY, value);
}

export function resolveApplicationLanguage(preference: LanguagePreference, system: AppLanguage): AppLanguage {
  return preference === 'system' ? system : preference;
}
