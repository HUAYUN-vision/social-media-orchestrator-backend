import { Logger } from '@nestjs/common';
import type { Update } from '@grammyjs/types';
import { Bot } from 'grammy';
import type { AppConfigService } from '../../config/app-config.service';
import { I18nService } from '../../i18n/i18n.service';
import type { AppBot, BotContext } from '../bot-context';
import { MiniAppService } from './mini-app.service';

const MINI_APP_URL = 'https://app.example.com';

interface ApiCall {
  method: string;
  payload: Record<string, unknown>;
}

function configStub(url?: string): AppConfigService {
  return {
    get: (key: string) => (key === 'MINI_APP_URL' ? url : undefined),
  } as unknown as AppConfigService;
}

function makeBot(): { bot: AppBot; calls: ApiCall[] } {
  const calls: ApiCall[] = [];
  const bot = new Bot<BotContext>('123456:test-token', {
    botInfo: {
      id: 123456,
      is_bot: true,
      first_name: 'Test',
      username: 'test_bot',
      can_join_groups: false,
      can_read_all_group_messages: false,
      supports_inline_queries: false,
      can_connect_to_business: false,
      has_main_web_app: false,
      has_topics_enabled: false,
      allows_users_to_create_topics: false,
    } as Bot['botInfo'],
  });
  bot.api.config.use((_prev, method, payload) => {
    calls.push({ method, payload });
    return Promise.resolve({ ok: true, result: true } as never);
  });
  return { bot, calls };
}

function startUpdate(chatType: 'private' | 'group', languageCode: string): Update {
  return {
    update_id: 1,
    message: {
      message_id: 1,
      date: 0,
      chat: { id: 42, type: chatType, first_name: 'A', title: 'Group' },
      from: { id: 42, is_bot: false, first_name: 'A', language_code: languageCode },
      text: '/start',
      entities: [{ type: 'bot_command' as const, offset: 0, length: 6 }],
    },
  } as unknown as Update;
}

describe('MiniAppService', () => {
  const i18n = new I18nService();

  beforeAll(() => {
    Logger.overrideLogger(false);
  });

  it('does nothing when MINI_APP_URL is unset', async () => {
    const { bot, calls } = makeBot();
    const service = new MiniAppService(i18n, configStub());
    service.register(bot);
    await service.init(bot);
    await bot.handleUpdate(startUpdate('private', 'en'));
    expect(calls).toEqual([]);
  });

  it('sets the default menu button on startup', async () => {
    const { bot, calls } = makeBot();
    const service = new MiniAppService(i18n, configStub(MINI_APP_URL));
    await service.init(bot);
    expect(calls).toEqual([
      {
        method: 'setChatMenuButton',
        payload: {
          menu_button: {
            type: 'web_app',
            text: 'Открыть сайт',
            web_app: { url: MINI_APP_URL },
          },
        },
      },
    ]);
  });

  it('answers /start in a private chat with a mini app button in the user language', async () => {
    const { bot, calls } = makeBot();
    const service = new MiniAppService(i18n, configStub(MINI_APP_URL));
    service.register(bot);
    await bot.handleUpdate(startUpdate('private', 'en-US'));

    expect(calls).toEqual([
      {
        method: 'sendMessage',
        payload: {
          chat_id: 42,
          text: 'Open the site with the button below.',
          reply_markup: {
            keyboard: [[{ text: 'Open site', web_app: { url: MINI_APP_URL } }]],
            resize_keyboard: true,
            is_persistent: true,
          },
        },
      },
      {
        method: 'setChatMenuButton',
        payload: {
          chat_id: 42,
          menu_button: {
            type: 'web_app',
            text: 'Open site',
            web_app: { url: MINI_APP_URL },
          },
        },
      },
    ]);
  });

  it('ignores /start outside a private chat', async () => {
    const { bot, calls } = makeBot();
    const service = new MiniAppService(i18n, configStub(MINI_APP_URL));
    service.register(bot);
    await bot.handleUpdate(startUpdate('group', 'ru'));
    expect(calls).toEqual([]);
  });
});
