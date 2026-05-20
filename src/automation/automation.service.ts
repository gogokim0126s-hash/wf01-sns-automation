import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { GoogleSheetsService } from '../google-sheets/google-sheets.service';
import { AnthropicService, SnsContentRequest } from '../anthropic/anthropic.service';
import { SlackService } from '../slack/slack.service';
import { SnsService, SnsPlatform } from '../sns/sns.service';

const PLATFORM_MAP: Record<string, SnsPlatform> = {
  instagram: 'instagram',
  tiktok: 'tiktok',
  youtube_shorts: 'youtube_shorts',
  threads: 'threads',
};

const CONTENT_TYPE_MAP: Record<string, SnsContentRequest['contentType']> = {
  프로필: 'profile',
  상담: 'reading',
  팁: 'tips',
  홍보: 'promotion',
};

@Injectable()
export class AutomationService {
  private readonly logger = new Logger(AutomationService.name);
  private isRunning = false;

  constructor(
    private readonly googleSheets: GoogleSheetsService,
    private readonly anthropic: AnthropicService,
    private readonly slack: SlackService,
    private readonly sns: SnsService,
    private readonly config: ConfigService,
  ) {}

  /**
   * 메인 크론 — 15분마다 Input Queue 폴링 및 처리
   * CRON_INTERVAL env로 오버라이드 가능
   */
  @Cron('*/15 * * * *', { name: 'input-queue-poll' })
  async processInputQueue(): Promise<void> {
    if (this.isRunning) {
      this.logger.warn('Previous run still in progress — skipping this cycle');
      return;
    }

    this.isRunning = true;
    this.logger.log('⏰ Input Queue polling started');

    try {
      const pendingRows = await this.googleSheets.getPendingInputQueue();

      if (!pendingRows.length) {
        this.logger.log('No pending rows found');
        return;
      }

      this.logger.log(`Found ${pendingRows.length} pending row(s)`);

      for (const row of pendingRows) {
        await this.processRow(row.rowIndex, row.id, row.brand, row.contentType, row.shamanName);
      }
    } catch (error) {
      this.logger.error(`Cron error: ${error.message}`);
      await this.slack.notifyError('CRON', 'CRON_ERROR', error.message);
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * 단일 큐 행 처리 — 상태 업데이트 → 콘텐츠 생성 → SNS 발행 → 로그 기록
   */
  async processRow(
    rowIndex: number,
    id: string,
    brand: string,
    contentType: string,
    shamanName: string,
  ): Promise<void> {
    this.logger.log(`Processing row ${rowIndex}: id=${id}, shamanName=${shamanName}, contentType=${contentType}`);

    // 1. 상태를 '처리중'으로 업데이트
    await this.googleSheets.updateInputQueueStatus(rowIndex, '처리중');

    const platforms: SnsPlatform[] = ['instagram', 'threads'];
    let successCount = 0;

    try {
      for (const platform of platforms) {
        try {
          // 2. Claude API로 콘텐츠 생성
          const contentRequest: SnsContentRequest = {
            shamanName,
            shamanSpecialty: contentType,
            platform,
            contentType: CONTENT_TYPE_MAP[contentType] || 'profile',
            language: 'ko',
            additionalContext: `브랜드: ${brand}`,
          };

          const content = await this.anthropic.generateSnsContent(contentRequest);
          this.logger.log(`Content generated for ${platform}: ${content.caption.substring(0, 60)}...`);

          // 3. SNS 발행
          const result = await this.sns.publish(platform, content, shamanName);

          // 4. 성공 로그
          await this.googleSheets.appendOutputLog({
            id,
            processedAt: new Date().toISOString(),
            platform,
            resultUrl: result.resultUrl,
            status: result.success ? '성공' : '실패',
          });

          if (result.success) {
            successCount++;
            await this.slack.notifySuccess(id, platform, result.resultUrl);
          } else {
            await this.googleSheets.appendErrorLog(id, 'PUBLISH_FAIL', result.errorMessage || '');
            await this.slack.notifyError(id, 'PUBLISH_FAIL', result.errorMessage || '');
          }
        } catch (platformError) {
          this.logger.error(`Error on ${platform} for ${id}: ${platformError.message}`);
          await this.googleSheets.appendErrorLog(id, 'PLATFORM_ERROR', platformError.message);
          await this.slack.notifyError(id, 'PLATFORM_ERROR', platformError.message);
        }
      }

      // 5. 최종 상태 업데이트
      const finalStatus = successCount === platforms.length ? '완료' : successCount > 0 ? '부분완료' : '실패';
      await this.googleSheets.updateInputQueueStatus(rowIndex, finalStatus);

      // 6. KPI 업데이트
      await this.googleSheets.updateKpi({
        contentOutput: successCount,
        automation: 1,
      });

      this.logger.log(`Row ${rowIndex} done: ${finalStatus} (${successCount}/${platforms.length} platforms)`);
    } catch (error) {
      this.logger.error(`Fatal error processing row ${rowIndex}: ${error.message}`);
      await this.googleSheets.updateInputQueueStatus(rowIndex, '오류');
      await this.googleSheets.appendErrorLog(id, 'FATAL_ERROR', error.message);
      await this.slack.notifyError(id, 'FATAL_ERROR', error.message);
    }
  }

  /**
   * 수동 트리거 (REST API에서 호출)
   */
  async triggerManually(): Promise<{ message: string; rowsProcessed: number }> {
    this.logger.log('Manual trigger invoked');
    await this.processInputQueue();
    return { message: 'Manual processing complete', rowsProcessed: 0 };
  }

  getStatus(): { isRunning: boolean; timestamp: string } {
    return { isRunning: this.isRunning, timestamp: new Date().toISOString() };
  }
}
