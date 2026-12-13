import { Injectable, Logger } from '@nestjs/common';
import { Keyboard } from 'grammy';
import { AppConfigService } from '../../config/app-config.service';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, type Locale } from '../../i18n/i18n.constants';
import { I18nService } from '../../i18n/i18n.service';
import type { AppBot } from '../bot-context';
import type { BotHandler } from '../bot-handler.interface';

/** Menu button label limit in Bot API `MenuButtonWebApp`. */
const MENU_BUTTON_TEXT_LIMIT = 64;

/**
 * Opens the site from `MINI_APP_URL` as a Telegram Mini App.
 * The button sits in the chat menu and, after /start, above the keyboard.
 * Web App buttons work only in a private chat with the bot.
 */
@Injectable()
export class MiniAppService implements BotHandler {
  private readonly logger = new Logger(MiniAppService.name);

  constructor(
    private readonly i18n: I18nService,
    private readonly config: AppConfigService,
  ) {}

  register(bot: AppBot): void {
    const url = this.config.get('MINI_APP_URL');
    if (!url) return;

    bot.chatType('private').command('start', async (ctx) => {
      const locale = localeFromLanguageCode(ctx.from?.language_code);
      const label = this.buttonLabel(locale);
      await ctx.reply(this.i18n.t(locale, 'start'), {
        reply_markup: new Keyboard().webApp(label, url).resized().persistent(),
      });
      await this.setMenuButton(bot, url, label, ctx.chat.id);
    });
  }

  async init(bot: AppBot): Promise<void> {
    const url = this.config.get('MINI_APP_URL');
    if (!url) {
      this.logger.log('MINI_APP_URL is not set, the open-site button is off');
      return;
    }
    await this.setMenuButton(bot, url, this.buttonLabel(DEFAULT_LOCALE));
  }

  private buttonLabel(locale: Locale): string {
    const label = this.i18n.t(locale, 'open-site');
    if (label.length <= MENU_BUTTON_TEXT_LIMIT) return label;
    this.logger.warn(`open-site (${locale}) is longer than ${MENU_BUTTON_TEXT_LIMIT} characters`);
    return label.slice(0, MENU_BUTTON_TEXT_LIMIT);
  }

  private async setMenuButton(
    bot: AppBot,
    url: string,
    text: string,
    chatId?: number,
  ): Promise<void> {
    try {
      await bot.api.setChatMenuButton({
        ...(chatId === undefined ? {} : { chat_id: chatId }),
        menu_button: { type: 'web_app', text, web_app: { url } },
      });
    } catch (err) {
      this.logger.warn(`Failed to set the mini app menu button: ${String(err)}`);
    }
  }
}

function localeFromLanguageCode(code: string | undefined): Locale {
  const base = code?.toLowerCase().split(/[-_]/)[0];
  if (base && (SUPPORTED_LOCALES as readonly string[]).includes(base)) return base as Locale;
  return DEFAULT_LOCALE;
}
