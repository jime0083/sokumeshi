import * as Localization from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import ja from './locales/ja.json';
import en from './locales/en.json';
import { loadStoredLanguage, resolveLanguage } from './language';

export { LANGUAGE_STORAGE_KEY, persistLanguage, resolveLanguage } from './language';
export type { SupportedLanguage } from './language';

function getDeviceLanguageTag(): string {
  try {
    const locales = (Localization as any).getLocales?.() ?? [];
    return String(locales[0]?.languageTag || (Localization as any).locale || 'en-US');
  } catch {
    return 'en-US';
  }
}

// Initialize i18next once at app startup. 保存済みの言語(requirements.md §3.3)は
// AsyncStorage の読み込みが非同期のため、まず端末の言語で同期的に初期化し、
// 保存値が読めたら changeLanguage で反映する(表示の一瞬の切り替わりは許容)。
export function initializeI18n() {
  const deviceLanguageTag = getDeviceLanguageTag();

  if (!i18n.isInitialized) {
    i18n
      .use(initReactI18next)
      .init({
        resources: {
          ja: { translation: ja },
          en: { translation: en },
        },
        lng: resolveLanguage({ storedValue: null, deviceLanguageTag }),
        fallbackLng: 'en',
        interpolation: { escapeValue: false },
      })
      .catch(() => {
        // no-op: avoid crashing on init errors
      });
  }

  return loadStoredLanguage()
    .then((storedValue) => {
      const language = resolveLanguage({ storedValue, deviceLanguageTag });
      if (i18n.language !== language) {
        return i18n.changeLanguage(language);
      }
    })
    .catch(() => {
      // no-op: 保存値が読めなくても、同期的に決めた言語のままにする
    });
}

export default i18n;


