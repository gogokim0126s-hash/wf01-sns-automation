import { Module } from '@nestjs/common';
import { AutomationService } from './automation.service';
import { AutomationController } from './automation.controller';
import { GoogleSheetsModule } from '../google-sheets/google-sheets.module';
import { AnthropicModule } from '../anthropic/anthropic.module';
import { SlackModule } from '../slack/slack.module';
import { SnsModule } from '../sns/sns.module';

@Module({
  imports: [GoogleSheetsModule, AnthropicModule, SlackModule, SnsModule],
  controllers: [AutomationController],
  providers: [AutomationService],
})
export class AutomationModule {}
