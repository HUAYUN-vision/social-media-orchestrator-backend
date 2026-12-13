import { Bot } from 'grammy';
import type { BotContext } from '../../src/telegram/bot-context';

/**
 * Real grammY Bot without network: botInfo is preset, start/stop are stubbed
 * and every Bot API call is answered with `{ ok: true }`.
 */
export function makeOfflineBot(): Bot<BotContext> {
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
  bot.api.config.use(() => Promise.resolve({ ok: true, result: true } as never));
  jest.spyOn(bot, 'start').mockResolvedValue(undefined);
  jest.spyOn(bot, 'stop').mockResolvedValue(undefined);
  return bot;
}
