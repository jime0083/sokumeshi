import AsyncStorage from '@react-native-async-storage/async-storage';

export type SupportedLanguage = 'ja' | 'en';

// requirements.md §3.3: 選択言語の保存キー
export const LANGUAGE_STORAGE_KEY = 'app-language';

function isSupportedLanguage(value: unknown): value is SupportedLanguage {
  return value === 'ja' || value === 'en';
}

/**
 * 保存値(AsyncStorage)と端末の言語タグから、使用する言語を決める純粋関数。
 * 保存値が 'ja' / 'en' のいずれかならそれを使う。それ以外(未保存・不正値)は端末の言語
 * (ja で始まれば ja、それ以外は en)を使う。
 */
export function resolveLanguage(params: {
  storedValue?: string | null;
  deviceLanguageTag?: string | null;
}): SupportedLanguage {
  const { storedValue, deviceLanguageTag } = params;
  if (isSupportedLanguage(storedValue)) {
    return storedValue;
  }
  return String(deviceLanguageTag ?? '').toLowerCase().startsWith('ja') ? 'ja' : 'en';
}

export async function loadStoredLanguage(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
  } catch {
    return null;
  }
}

export async function persistLanguage(language: SupportedLanguage): Promise<void> {
  try {
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // no-op: 保存に失敗しても表示言語の切り替え自体は継続する
  }
}
