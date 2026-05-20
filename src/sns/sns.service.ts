import { Injectable, Logger } from '@nestjs/common';
import { SnsContentResponse } from '../anthropic/anthropic.service';

export type SnsPlatform = 'instagram' | 'tiktok' | 'youtube_shorts' | 'threads';

export interface SnsPublishResult {
  platform: SnsPlatform;
  resultUrl: string;
  success: boolean;
  errorMessage?: string;
}

@Injectable()
export class SnsService {
  private readonly logger = new Logger(SnsService.name);

  /**
   * 플랫폼별 SNS 업로드 (현재는 스텁 — Phase C에서 실제 API 연동)
   * Instagram Graph API / TikTok API / YouTube Data API / Threads API
   */
  async publish(
    platform: SnsPlatform,
    content: SnsContentResponse,
    shamanName: string,
  ): Promise<SnsPublishResult> {
    this.logger.log(`Publishing to ${platform} for ${shamanName}`);

    try {
      switch (platform) {
        case 'instagram':
          return await this.publishInstagram(content, shamanName);
        case 'tiktok':
          return await this.publishTikTok(content, shamanName);
        case 'youtube_shorts':
          return await this.publishYouTubeShorts(content, shamanName);
        case 'threads':
          return await this.publishThreads(content, shamanName);
        default:
          throw new Error(`Unsupported platform: ${platform}`);
      }
    } catch (error) {
      this.logger.error(`Publish error on ${platform}: ${error.message}`);
      return { platform, resultUrl: '', success: false, errorMessage: error.message };
    }
  }

  private async publishInstagram(
    content: SnsContentResponse,
    shamanName: string,
  ): Promise<SnsPublishResult> {
    // TODO Phase C: Instagram Graph API 연동
    // POST /me/media → POST /me/media/publish
    this.logger.log(`[STUB] Instagram: ${content.caption.substring(0, 50)}...`);
    return {
      platform: 'instagram',
      resultUrl: `https://www.instagram.com/theshin_official/`,
      success: true,
    };
  }

  private async publishTikTok(
    content: SnsContentResponse,
    shamanName: string,
  ): Promise<SnsPublishResult> {
    // TODO Phase C: TikTok Content Posting API 연동
    this.logger.log(`[STUB] TikTok: ${content.caption.substring(0, 50)}...`);
    return {
      platform: 'tiktok',
      resultUrl: `https://www.tiktok.com/@theshin_official`,
      success: true,
    };
  }

  private async publishYouTubeShorts(
    content: SnsContentResponse,
    shamanName: string,
  ): Promise<SnsPublishResult> {
    // TODO Phase C: YouTube Data API v3 연동
    // videos.insert with part=snippet,status
    this.logger.log(`[STUB] YouTube Shorts: ${content.title || content.caption.substring(0, 50)}...`);
    return {
      platform: 'youtube_shorts',
      resultUrl: `https://www.youtube.com/@theshin_official`,
      success: true,
    };
  }

  private async publishThreads(
    content: SnsContentResponse,
    shamanName: string,
  ): Promise<SnsPublishResult> {
    // TODO Phase C: Threads API 연동
    this.logger.log(`[STUB] Threads: ${content.caption.substring(0, 50)}...`);
    return {
      platform: 'threads',
      resultUrl: `https://www.threads.net/@theshin_official`,
      success: true,
    };
  }
}
