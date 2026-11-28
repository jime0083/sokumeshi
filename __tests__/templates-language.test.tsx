/// <reference types="expo-router/types/expect" />
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { useCardStore } from '@/src/store/cardStore';
import i18n, { initializeI18n, LANGUAGE_STORAGE_KEY } from '@/src/i18n';

describe('templates screen language selection', () => {
  beforeEach(async () => {
    useCardStore.getState().reset();
    await AsyncStorage.removeItem(LANGUAGE_STORAGE_KEY);
    await initializeI18n();
    await i18n.changeLanguage('ja');
  });

  it('shows the Japanese template names unchanged', () => {
    renderRouter('./app', { initialUrl: '/templates' });

    expect(screen.getByText('テンプレート1')).toBeTruthy();
    expect(screen.getByText('テンプレート2')).toBeTruthy();
    expect(screen.getByText('テンプレート3')).toBeTruthy();
    expect(screen.getByText('テンプレート4')).toBeTruthy();
    expect(screen.getByText('テンプレート5')).toBeTruthy();
    expect(screen.getByText('テンプレート6')).toBeTruthy();
  });

  it('persists English and switches the template names to English when English is selected', async () => {
    renderRouter('./app', { initialUrl: '/templates' });

    fireEvent.press(screen.getByText('Language ▾'));
    fireEvent.press(screen.getByText('English'));

    await waitFor(() => expect(screen.getByText('Template 1')).toBeTruthy());
    expect(screen.getByText('Template 6')).toBeTruthy();

    expect(await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en');
  });
});
