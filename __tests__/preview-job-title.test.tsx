/// <reference types="expo-router/types/expect" />
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { useCardStore } from '@/src/store/cardStore';
import { saveCardImagesAndMeta } from '@/src/services/storage';
import i18n, { initializeI18n } from '@/src/i18n';

jest.mock('react-native-view-shot', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: React.forwardRef((props: any, ref: any) => <View ref={ref}>{props.children}</View>),
    captureRef: jest.fn().mockResolvedValue('ZmFrZS1iYXNlNjQ='),
  };
});

jest.mock('@/src/services/firebase', () => ({
  ensureAnonymousAuth: jest.fn().mockResolvedValue('test-uid'),
}));
jest.mock('@/src/services/storage', () => ({
  saveCardImagesAndMeta: jest.fn().mockResolvedValue({ shortUrl: 'https://sokumeshi-58f06.web.app/c/test-uid' }),
}));
jest.mock('@/src/services/saved', () => ({
  getSavedCardMeta: jest.fn().mockResolvedValue(null),
  setSavedCardMeta: jest.fn().mockResolvedValue(undefined),
  clearSavedCardMeta: jest.fn().mockResolvedValue(undefined),
}));

describe('preview screen save meta (jobTitle)', () => {
  beforeEach(async () => {
    useCardStore.getState().reset();
    await initializeI18n();
    await i18n.changeLanguage('ja');
    (saveCardImagesAndMeta as jest.Mock).mockClear();
  });

  it('does not include personalInfo.jobTitle when job title is not selected', async () => {
    renderRouter('./app', { initialUrl: '/templates' });

    fireEvent.press(screen.getByText('テンプレート1'));

    fireEvent.changeText(screen.getByPlaceholderText('氏名（日本語）'), '山田太郎');
    fireEvent.changeText(screen.getByPlaceholderText('氏名（英語）'), 'Taro Yamada');
    fireEvent.press(screen.getByText('裏面へ進む'));
    fireEvent.press(screen.getByText('名刺作成'));

    expect(screen).toHavePathname('/preview');

    await act(async () => {
      fireEvent.press(screen.getByText('保存'));
    });

    await waitFor(() => expect(saveCardImagesAndMeta).toHaveBeenCalledTimes(1));

    const { meta } = (saveCardImagesAndMeta as jest.Mock).mock.calls[0][0];
    expect(meta.personalInfo).not.toHaveProperty('jobTitle');
    expect(Object.values(meta.personalInfo)).not.toContain(undefined);
    expect(meta.personalInfo.nameJa).toBe('山田太郎');
    expect(meta.personalInfo.nameEn).toBe('Taro Yamada');
  });

  it('does not include personalInfo.jobTitle after selecting a job title then resetting it via the blank option (P-020)', async () => {
    renderRouter('./app', { initialUrl: '/templates' });

    fireEvent.press(screen.getByText('テンプレート1'));

    fireEvent.changeText(screen.getByPlaceholderText('氏名（日本語）'), '山田太郎');
    fireEvent.changeText(screen.getByPlaceholderText('氏名（英語）'), 'Taro Yamada');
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

    fireEvent.press(screen.getByText('裏面へ進む'));
    fireEvent.press(screen.getByText('名刺作成'));

    expect(screen).toHavePathname('/preview');

    await act(async () => {
      fireEvent.press(screen.getByText('保存'));
    });

    await waitFor(() => expect(saveCardImagesAndMeta).toHaveBeenCalledTimes(1));

    const { meta } = (saveCardImagesAndMeta as jest.Mock).mock.calls[0][0];
    expect(meta.personalInfo).not.toHaveProperty('jobTitle');
    expect(Object.values(meta.personalInfo)).not.toContain(undefined);
  });

  it('includes personalInfo.jobTitle when a job title is selected', async () => {
    renderRouter('./app', { initialUrl: '/templates' });

    fireEvent.press(screen.getByText('テンプレート1'));

    fireEvent.changeText(screen.getByPlaceholderText('氏名（日本語）'), '山田太郎');
    fireEvent.changeText(screen.getByPlaceholderText('氏名（英語）'), 'Taro Yamada');
    useCardStore.getState().setPersonalInfo({ jobTitle: 'Engineer' });
    fireEvent.press(screen.getByText('裏面へ進む'));
    fireEvent.press(screen.getByText('名刺作成'));

    expect(screen).toHavePathname('/preview');

    await act(async () => {
      fireEvent.press(screen.getByText('保存'));
    });

    await waitFor(() => expect(saveCardImagesAndMeta).toHaveBeenCalledTimes(1));

    const { meta } = (saveCardImagesAndMeta as jest.Mock).mock.calls[0][0];
    expect(meta.personalInfo.jobTitle).toBe('Engineer');
  });
});
