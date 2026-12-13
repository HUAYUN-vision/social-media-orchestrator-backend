import { Logger } from '@nestjs/common';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from './i18n.constants';
import { I18nService } from './i18n.service';

describe('I18nService', () => {
  const i18n = new I18nService();

  beforeAll(() => {
    Logger.overrideLogger(false);
  });

  it('has the same keys in every locale', () => {
    const reference = i18n.keys(DEFAULT_LOCALE).sort();
    expect(reference).toEqual(['bot-about', 'bot-description', 'bot-name', 'open-site', 'start']);
    for (const locale of SUPPORTED_LOCALES) {
      expect({ locale, keys: i18n.keys(locale).sort() }).toEqual({ locale, keys: reference });
    }
  });

  it('returns the text, not the bare key', () => {
    for (const locale of SUPPORTED_LOCALES) {
      for (const key of i18n.keys(locale)) {
        expect(i18n.t(locale, key)).not.toBe(key);
      }
    }
  });

  it('returns the key for an unknown message', () => {
    expect(i18n.t('en', 'no-such-key')).toBe('no-such-key');
  });
});
