import { Module } from '@nestjs/common';
import { Bot } from 'grammy';
import { AppConfigService } from '../config/app-config.service';
import { I18nModule } from '../i18n/i18n.module';
import type { BotContext } from './bot-context';
import type { BotHandler } from './bot-handler.interface';
import { MiniAppService } from './mini-app/mini-app.service';
import { BotProfileService } from './profile/bot-profile.service';
import { BOT, BOT_HANDLERS } from './telegram.constants';
import { TelegramWebhookController } from './telegram-webhook.controller';
import { TelegramService } from './telegram.service';

@Module({
  imports: [I18nModule],
  controllers: [TelegramWebhookController],
  providers: [
    {
      provide: BOT,
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => new Bot<BotContext>(config.get('BOT_TOKEN')),
    },
    BotProfileService,
    MiniAppService,
    {
      provide: BOT_HANDLERS,
      inject: [BotProfileService, MiniAppService],
      useFactory: (...handlers: BotHandler[]) => handlers,
    },
    TelegramService,
  ],
  exports: [BOT],
})
export class TelegramModule {}
