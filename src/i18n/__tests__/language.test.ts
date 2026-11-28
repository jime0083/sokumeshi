import { resolveLanguage } from '@/src/i18n/language';

describe('resolveLanguage', () => {
  it('uses the stored value when it is en', () => {
    expect(resolveLanguage({ storedValue: 'en', deviceLanguageTag: 'ja-JP' })).toBe('en');
  });

  it('uses the stored value when it is ja', () => {
    expect(resolveLanguage({ storedValue: 'ja', deviceLanguageTag: 'en-US' })).toBe('ja');
  });

  it('falls back to the device language (ja) when there is no stored value', () => {
    expect(resolveLanguage({ storedValue: null, deviceLanguageTag: 'ja-JP' })).toBe('ja');
  });

  it('falls back to the device language (en) when there is no stored value', () => {
    expect(resolveLanguage({ storedValue: null, deviceLanguageTag: 'en-US' })).toBe('en');
  });

  it('falls back to the device language when the stored value is invalid', () => {
    expect(resolveLanguage({ storedValue: 'fr', deviceLanguageTag: 'ja-JP' })).toBe('ja');
    expect(resolveLanguage({ storedValue: 'fr', deviceLanguageTag: 'en-US' })).toBe('en');
  });

  it('falls back to en when there is neither a stored value nor a device language', () => {
    expect(resolveLanguage({ storedValue: undefined, deviceLanguageTag: undefined })).toBe('en');
  });
});
