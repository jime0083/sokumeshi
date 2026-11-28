import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n, { initializeI18n, LANGUAGE_STORAGE_KEY } from '@/src/i18n';

// 端末の言語は常に日本語(ja-JP)として固定し、保存された言語設定が端末の言語に優先して
// 復元されることを確認する(requirements.md §3.3: 選択言語はAsyncStorageに保存し、再起動後も保持する)。
jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageTag: 'ja-JP' }],
}));

describe('initializeI18n restores the saved language on startup', () => {
  beforeEach(async () => {
    await AsyncStorage.removeItem(LANGUAGE_STORAGE_KEY);
  });

  it('stays English after a restart when English was selected, even though the device language is Japanese', async () => {
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');

    await initializeI18n();

    expect(i18n.language).toBe('en');
  });

  it('uses Japanese after a restart when Japanese was selected', async () => {
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, 'ja');

    await initializeI18n();

    expect(i18n.language).toBe('ja');
  });

  it('falls back to the device language (Japanese) when nothing was saved yet', async () => {
    await initializeI18n();

    expect(i18n.language).toBe('ja');
  });
});
