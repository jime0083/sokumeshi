/// <reference types="expo-router/types/expect" />
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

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

function fillCardAndGoToPreview(templateNumber: number, { withPortfolioLinks = true } = {}) {
  renderRouter('./app', { initialUrl: '/templates' });

  const templateLabel = i18n.t('templateSelect.templateName', { number: templateNumber });
  fireEvent.press(screen.getByText(templateLabel));
  const nameJaField = screen.queryByPlaceholderText(i18n.t('frontForm.nameJa'));
  if (nameJaField) {
    fireEvent.changeText(nameJaField, '山田太郎');
  }
  fireEvent.changeText(screen.getByPlaceholderText(i18n.t('frontForm.nameEn')), 'Taro Yamada');
  fireEvent.press(screen.getByText(i18n.t('frontForm.goToBack')));

  expect(screen).toHavePathname('/back');

  fireEvent.changeText(screen.getByPlaceholderText('JavaScript, TypeScript, Python'), 'TypeScript');
  fireEvent.changeText(screen.getByPlaceholderText('React, React Native, Django'), 'React');
  fireEvent.changeText(screen.getAllByPlaceholderText(i18n.t('backForm.careerPlaceholder'))[0], '経歴1行目');
  if (withPortfolioLinks) {
    fireEvent.changeText(screen.getAllByPlaceholderText('URL')[0], 'https://portfolio.example.com/a');
    fireEvent.changeText(screen.getAllByPlaceholderText('URL')[1], 'https://portfolio.example.com/b');
  }

  fireEvent.press(screen.getByText(i18n.t('backForm.create')));
  expect(screen).toHavePathname('/preview');
}

describe('card headings (TemplateSet) translation', () => {
  beforeEach(async () => {
    useCardStore.getState().reset();
    await initializeI18n();
    await i18n.changeLanguage('ja');
  });

  describe('ja (current wording unchanged)', () => {
    it('shows the current card headings for the vertical template (Template 1)', () => {
      fillCardAndGoToPreview(1);

      expect(screen.getAllByText('言語・スキル').length).toBeGreaterThan(0);
      expect(screen.getAllByText('FW(フレームワーク)').length).toBeGreaterThan(0);
      expect(screen.getAllByText('経歴').length).toBeGreaterThan(0);
      expect(screen.getAllByText('ポートフォリオ').length).toBeGreaterThan(0);
    });

    it('shows the current card headings for the horizontal template (Template 4)', () => {
      fillCardAndGoToPreview(4);

      expect(screen.getAllByText('言語・スキル').length).toBeGreaterThan(0);
      expect(screen.getAllByText('FW(フレームワーク)').length).toBeGreaterThan(0);
      expect(screen.getAllByText('経歴').length).toBeGreaterThan(0);
      expect(screen.getAllByText('ポートフォリオ').length).toBeGreaterThan(0);
    });

    it('shows the Japanese name on the vertical template front (Template 1, P-021)', () => {
      fillCardAndGoToPreview(1);

      expect(screen.getAllByText('山田太郎').length).toBeGreaterThan(0);
    });

    it('shows the Japanese name on the horizontal template front (Template 4, P-021)', () => {
      fillCardAndGoToPreview(4);

      expect(screen.getAllByText('山田太郎').length).toBeGreaterThan(0);
    });

    it('hides the portfolio heading when there are no portfolio links', () => {
      fillCardAndGoToPreview(1, { withPortfolioLinks: false });

      expect(screen.queryAllByText('ポートフォリオ').length).toBe(0);
    });

    it('keeps the current name/job sizes and spacing on the vertical template front (Template 1, P-022)', () => {
      useCardStore.getState().setPersonalInfo({ jobTitle: 'Engineer' });
      fillCardAndGoToPreview(1);

      expect(screen.getAllByText('山田太郎')[0]).toHaveStyle({ marginTop: 12, fontSize: 20 });
      expect(screen.getAllByText('Taro Yamada')[0]).toHaveStyle({ marginTop: 4, fontSize: 14 });
      expect(screen.getAllByText('Engineer')[0]).toHaveStyle({ fontSize: 18 });
    });

    it('keeps the current name/job sizes and spacing on the horizontal template front (Template 4, P-022)', () => {
      useCardStore.getState().setPersonalInfo({ jobTitle: 'Engineer' });
      fillCardAndGoToPreview(4);

      expect(screen.getAllByText('山田太郎')[0]).toHaveStyle({ marginTop: 8, fontSize: 20 });
      expect(screen.getAllByText('Taro Yamada')[0]).toHaveStyle({ marginTop: 4, fontSize: 10 });
      expect(screen.getAllByText('Engineer')[0]).toHaveStyle({ marginTop: 6, fontSize: 14 });
    });

    it('does not bold the English name on the vertical template front (Template 1, P-023)', () => {
      fillCardAndGoToPreview(1);

      expect(screen.getAllByText('Taro Yamada')[0]).not.toHaveStyle({ fontWeight: '700' });
    });

    it('does not bold the English name on the horizontal template front (Template 4, P-023)', () => {
      fillCardAndGoToPreview(4);

      expect(screen.getAllByText('Taro Yamada')[0]).not.toHaveStyle({ fontWeight: '700' });
    });
  });

  describe('en (requirements.md §3.3 wording)', () => {
    beforeEach(async () => {
      await i18n.changeLanguage('en');
    });

    it('shows the English card headings for the vertical template (Template 1)', () => {
      fillCardAndGoToPreview(1);

      expect(screen.getAllByText('Skills').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Frameworks').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Career').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Portfolio').length).toBeGreaterThan(0);
    });

    it('shows the English card headings for the horizontal template (Template 4)', () => {
      fillCardAndGoToPreview(4);

      expect(screen.getAllByText('Skills').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Frameworks').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Career').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Portfolio').length).toBeGreaterThan(0);
    });

    it('hides the portfolio heading when there are no portfolio links', () => {
      fillCardAndGoToPreview(1, { withPortfolioLinks: false });

      expect(screen.queryAllByText('Portfolio').length).toBe(0);
    });

    it('does not show the Japanese name on the vertical template front (Template 1, P-021)', () => {
      useCardStore.getState().setPersonalInfo({ nameJa: '山田太郎' });
      fillCardAndGoToPreview(1);

      expect(screen.queryAllByText('山田太郎').length).toBe(0);
    });

    it('does not show the Japanese name on the horizontal template front (Template 4, P-021)', () => {
      useCardStore.getState().setPersonalInfo({ nameJa: '山田太郎' });
      fillCardAndGoToPreview(4);

      expect(screen.queryAllByText('山田太郎').length).toBe(0);
    });

    it('moves the English name up and swaps the name/job sizes on the vertical template front (Template 1, P-022)', () => {
      useCardStore.getState().setPersonalInfo({ nameJa: '山田太郎', jobTitle: 'Engineer' });
      fillCardAndGoToPreview(1);

      expect(screen.queryAllByText('山田太郎').length).toBe(0);
      expect(screen.getAllByText('Taro Yamada')[0]).toHaveStyle({ fontSize: 18 });
      expect(screen.getAllByText('Engineer')[0]).toHaveStyle({ fontSize: 14 });
    });

    it('moves the English name up and swaps the name/job sizes on the horizontal template front (Template 4, P-022)', () => {
      useCardStore.getState().setPersonalInfo({ nameJa: '山田太郎', jobTitle: 'Engineer' });
      fillCardAndGoToPreview(4);

      expect(screen.queryAllByText('山田太郎').length).toBe(0);
      expect(screen.getAllByText('Taro Yamada')[0]).toHaveStyle({ marginTop: 8, fontSize: 11 });
      expect(screen.getAllByText('Engineer')[0]).toHaveStyle({ fontSize: 10 });
    });

    it('bolds the English name at 18pt on the vertical template front (Template 1, P-023)', () => {
      useCardStore.getState().setPersonalInfo({ nameJa: '山田太郎', jobTitle: 'Engineer' });
      fillCardAndGoToPreview(1);

      expect(screen.getAllByText('Taro Yamada')[0]).toHaveStyle({ fontWeight: '700', fontSize: 18, color: '#666' });
      expect(screen.getAllByText('Engineer')[0]).toHaveStyle({ fontSize: 14 });
    });

    it('reserves the same row heights as the ja layout on the vertical template front, keeping job/SNS position unchanged (Template 1, P-024)', () => {
      useCardStore.getState().setPersonalInfo({ nameJa: '山田太郎', jobTitle: 'Engineer' });
      fillCardAndGoToPreview(1);

      // 不可視のスペーサーは VoiceOver から隠す(accessibilityElementsHidden)ため、
      // クエリでは includeHiddenElements を指定して探す
      const hiddenOption = { includeHiddenElements: true };
      // ja の nameJa 行(marginTop 12・fontSize 20・fontWeight 600)と同じ高さを不可視のスペーサーで確保する
      expect(screen.getByTestId('front1EnNameSpacer', hiddenOption)).toHaveStyle({ marginTop: 12, fontSize: 20, fontWeight: '600', opacity: 0 });
      // ja の nameEn 行(marginTop 4・fontSize 14)は空きとして残す
      expect(screen.getByTestId('front1EnNameEnSpacer', hiddenOption)).toHaveStyle({ marginTop: 4, fontSize: 14, opacity: 0 });
      // ja の job 行(jobLarge・fontSize 18)と同じ高さを不可視のスペーサーで確保する
      expect(screen.getByTestId('front1EnJobSpacer', hiddenOption)).toHaveStyle({ marginTop: 8, fontSize: 18, opacity: 0 });
    });

    it('bolds the English name and shrinks it to 11pt on the horizontal template front (Template 4, P-023)', () => {
      useCardStore.getState().setPersonalInfo({ nameJa: '山田太郎', jobTitle: 'Engineer' });
      fillCardAndGoToPreview(4);

      expect(screen.getAllByText('Taro Yamada')[0]).toHaveStyle({ fontWeight: '700', fontSize: 11 });
      expect(screen.getAllByText('Engineer')[0]).toHaveStyle({ fontSize: 10 });
    });
  });
});
