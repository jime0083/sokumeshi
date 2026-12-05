/// <reference types="expo-router/types/expect" />
import { Alert } from 'react-native';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { useCardStore } from '@/src/store/cardStore';
import i18n, { initializeI18n } from '@/src/i18n';

jest.mock('@/src/services/firebase', () => ({
  ensureAnonymousAuth: jest.fn().mockResolvedValue('test-uid'),
}));
jest.mock('@/src/services/storage', () => ({
  saveCardImagesAndMeta: jest.fn().mockResolvedValue({}),
}));
jest.mock('@/src/services/saved', () => ({
  getSavedCardMeta: jest.fn().mockResolvedValue(null),
  setSavedCardMeta: jest.fn().mockResolvedValue(undefined),
  clearSavedCardMeta: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('expo-media-library', () => ({
  requestPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  saveToLibraryAsync: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn().mockResolvedValue({ canceled: true }),
}));

describe('front / back screens translation', () => {
  beforeEach(async () => {
    useCardStore.getState().reset();
    await initializeI18n();
    await i18n.changeLanguage('ja');
  });

  describe('ja (current wording unchanged)', () => {
    it('shows the current front-screen wording', () => {
      renderRouter('./app', { initialUrl: '/front' });

      expect(screen.getByText('選択してください')).toBeTruthy();
      expect(screen.getByText('SNS・連絡先')).toBeTruthy();
      expect(screen.getAllByText('サービスを選択').length).toBe(4);
      expect(screen.getByText('裏面へ進む')).toBeTruthy();
    });

    it('shows the current job modal labels and keeps the saved value unchanged', async () => {
      renderRouter('./app', { initialUrl: '/front' });

      fireEvent.press(screen.getByText('選択してください'));

      expect(screen.getByText('エンジニア')).toBeTruthy();
      expect(screen.getByText('個人開発者')).toBeTruthy();

      fireEvent.press(screen.getByText('エンジニア'));

      await waitFor(() =>
        expect(useCardStore.getState().draft.personalInfo.jobTitle).toBe('Engineer')
      );
      expect(screen.getByText('Engineer')).toBeTruthy();
    });

    it('resets jobTitle to unselected via the blank option at the top of the job modal (P-020)', async () => {
      renderRouter('./app', { initialUrl: '/front' });

      fireEvent.press(screen.getByText('選択してください'));
      fireEvent.press(screen.getByText('エンジニア'));

      await waitFor(() =>
        expect(useCardStore.getState().draft.personalInfo.jobTitle).toBe('Engineer')
      );
      // _layout の起動時言語解決(非同期)が端末言語フォールバックで en に戻すことがあるため、
      // この画面テストでは ja を明示し直す(3-8 で把握済みの理論上の競合。アプリコードは変更しない)
      await act(async () => {
        await i18n.changeLanguage('ja');
      });

      fireEvent.press(screen.getByText('Engineer'));
      fireEvent.press(screen.getByLabelText('未選択'));

      await waitFor(() =>
        expect(useCardStore.getState().draft.personalInfo.jobTitle).toBeUndefined()
      );
      expect(screen.getByText('選択してください')).toBeTruthy();
    });

    it('shows the current alert wording when the name is empty', () => {
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      renderRouter('./app', { initialUrl: '/front' });

      fireEvent.press(screen.getByText('裏面へ進む'));

      expect(alertSpy).toHaveBeenCalledWith('名前が入力されていません');
      alertSpy.mockRestore();
    });

    it('shows the Japanese name field and still requires it even when the English name is filled (P-021)', () => {
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      renderRouter('./app', { initialUrl: '/front' });

      expect(screen.getByPlaceholderText('氏名（日本語）')).toBeTruthy();
      fireEvent.changeText(screen.getByPlaceholderText('氏名（英語）'), 'Taro Yamada');
      fireEvent.press(screen.getByText('裏面へ進む'));

      expect(alertSpy).toHaveBeenCalledWith('名前が入力されていません');
      expect(screen).toHavePathname('/front');
      alertSpy.mockRestore();
    });

    it('shows the current back-screen wording', () => {
      renderRouter('./app', { initialUrl: '/back' });

      expect(screen.getAllByPlaceholderText('30文字程度').length).toBe(3);
      expect(screen.getByText('ポートフォリオ')).toBeTruthy();
    });
  });

  describe('en (requirements.md §3.3 wording)', () => {
    beforeEach(async () => {
      await i18n.changeLanguage('en');
    });

    it('shows the English front-screen wording', () => {
      renderRouter('./app', { initialUrl: '/front' });

      expect(screen.getByText('Please select')).toBeTruthy();
      expect(screen.getByText('SNS / Contact')).toBeTruthy();
      expect(screen.getAllByText('Select a service').length).toBe(4);
      expect(screen.getByText('Go to back side')).toBeTruthy();
    });

    it('shows the English job modal labels and saves the same values as before', async () => {
      renderRouter('./app', { initialUrl: '/front' });

      fireEvent.press(screen.getByText('Please select'));

      expect(screen.getByText('Engineer')).toBeTruthy();
      expect(screen.getByText('Individual Developer')).toBeTruthy();

      fireEvent.press(screen.getByText('Individual Developer'));

      await waitFor(() =>
        expect(useCardStore.getState().draft.personalInfo.jobTitle).toBe('Individual Developer')
      );
      expect(screen.getByText('Individual Developer')).toBeTruthy();
    });

    it('shows the English alert wording when the name is empty', () => {
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      renderRouter('./app', { initialUrl: '/front' });

      fireEvent.press(screen.getByText('Go to back side'));

      expect(alertSpy).toHaveBeenCalledWith('Please enter your name');
      alertSpy.mockRestore();
    });

    it('hides the Japanese name field and goes to back with only the English name filled (P-021)', () => {
      renderRouter('./app', { initialUrl: '/front' });

      expect(screen.queryByPlaceholderText('Name (Japanese)')).toBeNull();
      fireEvent.changeText(screen.getByPlaceholderText('Name (English)'), 'Taro Yamada');
      fireEvent.press(screen.getByText('Go to back side'));

      expect(screen).toHavePathname('/back');
    });

    it('shows the English back-screen wording', () => {
      renderRouter('./app', { initialUrl: '/back' });

      expect(screen.getAllByPlaceholderText('Up to 30 characters').length).toBe(3);
      expect(screen.getByText('Portfolio')).toBeTruthy();
    });
  });
});
