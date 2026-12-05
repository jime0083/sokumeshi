/// <reference types="expo-router/types/expect" />
import { Alert } from 'react-native';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { useCardStore } from '@/src/store/cardStore';
import { saveCardImagesAndMeta } from '@/src/services/storage';
import { IMAGE_TOO_LARGE_MESSAGE, ImageTooLargeError } from '@/src/services/cardImage';
import i18n, { initializeI18n } from '@/src/i18n';

const mockCaptureRef = jest.fn().mockResolvedValue('ZmFrZS1iYXNlNjQ=');

jest.mock('react-native-view-shot', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: React.forwardRef((props: any, ref: any) => <View ref={ref}>{props.children}</View>),
    captureRef: (...args: unknown[]) => mockCaptureRef(...args),
  };
});

const mockRequestPermissionsAsync = jest.fn().mockResolvedValue({ status: 'granted' });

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
jest.mock('expo-media-library', () => ({
  requestPermissionsAsync: (...args: unknown[]) => mockRequestPermissionsAsync(...args),
  saveToLibraryAsync: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file:///cache/',
  writeAsStringAsync: jest.fn().mockResolvedValue(undefined),
}));

function goToPreview() {
  renderRouter('./app', { initialUrl: '/templates' });

  fireEvent.press(screen.getByText(i18n.t('templateSelect.templateName', { number: 1 })));
  const nameJaField = screen.queryByPlaceholderText(i18n.t('frontForm.nameJa'));
  if (nameJaField) {
    fireEvent.changeText(nameJaField, '山田太郎');
  }
  fireEvent.changeText(screen.getByPlaceholderText(i18n.t('frontForm.nameEn')), 'Taro Yamada');
  fireEvent.press(screen.getByText(i18n.t('frontForm.goToBack')));
  fireEvent.press(screen.getByText(i18n.t('backForm.create')));

  expect(screen).toHavePathname('/preview');
}

describe('preview screen translation', () => {
  beforeEach(async () => {
    useCardStore.getState().reset();
    await initializeI18n();
    await i18n.changeLanguage('ja');
    mockCaptureRef.mockReset();
    mockCaptureRef.mockResolvedValue('ZmFrZS1iYXNlNjQ=');
    mockRequestPermissionsAsync.mockReset();
    mockRequestPermissionsAsync.mockResolvedValue({ status: 'granted' });
    (saveCardImagesAndMeta as jest.Mock).mockClear();
    (saveCardImagesAndMeta as jest.Mock).mockResolvedValue({ shortUrl: 'https://sokumeshi-58f06.web.app/c/test-uid' });
  });

  describe('ja (current wording unchanged)', () => {
    it('shows the current QR description and button wording', () => {
      goToPreview();

      expect(screen.getByText('名刺QRコード(QRコードは保存ボタンタップ後に生成されます)')).toBeTruthy();
      expect(screen.getByText('保存')).toBeTruthy();
      expect(screen.getByText('画像にしてスマホに保存')).toBeTruthy();
    });

    it('keeps the current "saving" wording value (shown only during the async save)', () => {
      expect(i18n.t('preview.saving')).toBe('保存中...');
    });

    it('shows the current alert when no template is selected', () => {
      renderRouter('./app', { initialUrl: '/preview' });
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

      fireEvent.press(screen.getByText('保存'));

      expect(alertSpy).toHaveBeenCalledWith('エラー', 'テンプレートが選択されていません');
      alertSpy.mockRestore();
    });

    it('shows the current alert when capture fails while saving to Firebase', async () => {
      goToPreview();
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      mockCaptureRef.mockResolvedValueOnce('').mockResolvedValueOnce('ZmFrZS1iYXNlNjQ=');

      await act(async () => {
        fireEvent.press(screen.getByText('保存'));
      });

      await waitFor(() =>
        expect(alertSpy).toHaveBeenCalledWith(
          'エラー',
          'Firebase: Error (Error).\n画像のキャプチャに失敗しました'
        )
      );
      alertSpy.mockRestore();
    });

    it('shows the current alert on a successful Firebase save', async () => {
      goToPreview();
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

      await act(async () => {
        fireEvent.press(screen.getByText('保存'));
      });

      await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('保存完了', 'Firebaseにアップロードしました'));
      alertSpy.mockRestore();
    });

    it('shows the current size-guard alert (requirements.md §4.3)', async () => {
      goToPreview();
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      (saveCardImagesAndMeta as jest.Mock).mockRejectedValueOnce(new ImageTooLargeError());

      await act(async () => {
        fireEvent.press(screen.getByText('保存'));
      });

      await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('エラー', IMAGE_TOO_LARGE_MESSAGE));
      alertSpy.mockRestore();
    });

    it('shows the current alert when photo permission is denied', async () => {
      goToPreview();
      mockRequestPermissionsAsync.mockResolvedValueOnce({ status: 'denied' });
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

      await act(async () => {
        fireEvent.press(screen.getByText('画像にしてスマホに保存'));
      });

      await waitFor(() =>
        expect(alertSpy).toHaveBeenCalledWith('権限エラー', '設定アプリから写真へのアクセスを許可してください。')
      );
      alertSpy.mockRestore();
    });

    it('shows the current alert when capture fails while saving to the camera roll', async () => {
      goToPreview();
      mockCaptureRef.mockResolvedValueOnce('').mockResolvedValueOnce('');
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

      await act(async () => {
        fireEvent.press(screen.getByText('画像にしてスマホに保存'));
      });

      await waitFor(() =>
        expect(alertSpy).toHaveBeenCalledWith('エラー', '画像のキャプチャに失敗しました。')
      );
      alertSpy.mockRestore();
    });

    it('shows the current alert on a successful camera roll save', async () => {
      goToPreview();
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

      await act(async () => {
        fireEvent.press(screen.getByText('画像にしてスマホに保存'));
      });

      await waitFor(() =>
        expect(alertSpy).toHaveBeenCalledWith('保存しました', '名刺画像をカメラロールに保存しました。')
      );
      alertSpy.mockRestore();
    });
  });

  describe('en (requirements.md §3.3 wording)', () => {
    beforeEach(async () => {
      await i18n.changeLanguage('en');
    });

    it('shows the English QR description and button wording', () => {
      goToPreview();

      expect(screen.getByText('Card QR code (generated after you tap Save)')).toBeTruthy();
      expect(screen.getByText('Save')).toBeTruthy();
      expect(screen.getByText('Save as image to phone')).toBeTruthy();
    });

    it('translates the "saving" wording', () => {
      expect(i18n.t('preview.saving')).toBe('Saving...');
    });

    it('shows the English alert when no template is selected', () => {
      renderRouter('./app', { initialUrl: '/preview' });
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

      fireEvent.press(screen.getByText('Save'));

      expect(alertSpy).toHaveBeenCalledWith('Error', 'No template selected');
      alertSpy.mockRestore();
    });

    it('shows the English alert when capture fails while saving to Firebase', async () => {
      goToPreview();
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      mockCaptureRef.mockResolvedValueOnce('').mockResolvedValueOnce('ZmFrZS1iYXNlNjQ=');

      await act(async () => {
        fireEvent.press(screen.getByText('Save'));
      });

      await waitFor(() =>
        expect(alertSpy).toHaveBeenCalledWith(
          'Error',
          'Firebase: Error (Error).\nFailed to capture the image.'
        )
      );
      alertSpy.mockRestore();
    });

    it('shows the English alert on a successful Firebase save', async () => {
      goToPreview();
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

      await act(async () => {
        fireEvent.press(screen.getByText('Save'));
      });

      await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('Saved', 'Uploaded to Firebase'));
      alertSpy.mockRestore();
    });

    it('shows the English size-guard alert (requirements.md §4.3)', async () => {
      goToPreview();
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      (saveCardImagesAndMeta as jest.Mock).mockRejectedValueOnce(new ImageTooLargeError());

      await act(async () => {
        fireEvent.press(screen.getByText('Save'));
      });

      await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('Error', 'The image is too large to save.'));
      alertSpy.mockRestore();
    });

    it('shows the English alert when photo permission is denied', async () => {
      goToPreview();
      mockRequestPermissionsAsync.mockResolvedValueOnce({ status: 'denied' });
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

      await act(async () => {
        fireEvent.press(screen.getByText('Save as image to phone'));
      });

      await waitFor(() =>
        expect(alertSpy).toHaveBeenCalledWith(
          'Permission error',
          'Please allow photo access in the Settings app.'
        )
      );
      alertSpy.mockRestore();
    });

    it('shows the English alert when capture fails while saving to the camera roll', async () => {
      goToPreview();
      mockCaptureRef.mockResolvedValueOnce('').mockResolvedValueOnce('');
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

      await act(async () => {
        fireEvent.press(screen.getByText('Save as image to phone'));
      });

      await waitFor(() =>
        expect(alertSpy).toHaveBeenCalledWith('Error', 'Failed to capture the image.')
      );
      alertSpy.mockRestore();
    });

    it('shows the English alert on a successful camera roll save', async () => {
      goToPreview();
      const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

      await act(async () => {
        fireEvent.press(screen.getByText('Save as image to phone'));
      });

      await waitFor(() =>
        expect(alertSpy).toHaveBeenCalledWith('Saved', 'Saved the card images to your camera roll.')
      );
      alertSpy.mockRestore();
    });
  });
});
