import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

export type SlackChannel = 'success' | 'error' | 'ops';

@Injectable()
export class SlackService {
  private readonly logger = new Logger(SlackService.name);
  private botToken: string;
  private channelMap: Record<SlackChannel, string>;

  constructor(private readonly configService: ConfigService) {
    this.botToken = this.configService.get<string>('slack.botToken');
    this.channelMap = {
      success: this.configService.get<string>('slack.successChannelId'),
      error: this.configService.get<string>('slack.errorChannelId'),
      ops: this.configService.get<string>('slack.opsChannelId'),
    };

    if (!this.botToken) {
      this.logger.warn('SLACK_BOT_TOKEN not set — Slack notifications disabled');
    } else {
      this.logger.log('Slack client initialized ✅');
    }
  }

  async sendMessage(channel: SlackChannel, text: string, blocks?: object[]): Promise<void> {
    if (!this.botToken) return;

    const channelId = this.channelMap[channel];
    if (!channelId) {
      this.logger.warn(`Unknown Slack channel: ${channel}`);
      return;
    }

    try {
      const payload: Record<string, unknown> = { channel: channelId, text };
      if (blocks?.length) payload.blocks = blocks;

      const res = await axios.post('https://slack.com/api/chat.postMessage', payload, {
        headers: {
          Authorization: `Bearer ${this.botToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!res.data.ok) {
        this.logger.error(`Slack API error: ${res.data.error}`);
      }
    } catch (error) {
      this.logger.error(`Slack send error: ${error.message}`);
    }
  }

  async notifySuccess(id: string, platform: string, resultUrl: string): Promise<void> {
    const blocks = [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `✅ *WF-01 콘텐츠 발행 완료*\n*ID:* ${id}\n*플랫폼:* ${platform}\n*URL:* ${resultUrl || '(URL 없음)'}`,
        },
      },
    ];
    await this.sendMessage('success', `✅ WF-01 완료 | ${id} | ${platform}`, blocks);
  }

  async notifyError(id: string, errorCode: string, errorMessage: string): Promise<void> {
    const blocks = [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `🚨 *WF-01 처리 오류*\n*ID:* ${id}\n*에러 코드:* ${errorCode}\n*메시지:* ${errorMessage}`,
        },
      },
    ];
    await this.sendMessage('error', `🚨 WF-01 오류 | ${id} | ${errorCode}`, blocks);
  }

  async notifyOps(message: string): Promise<void> {
    await this.sendMessage('ops', `ℹ️ WF-01 OPS | ${message}`);
  }
}
