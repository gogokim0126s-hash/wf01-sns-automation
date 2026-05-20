import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';

export interface SnsContentRequest {
  shamanName: string;
  shamanSpecialty: string;
  platform: 'instagram' | 'tiktok' | 'youtube_shorts' | 'threads';
  contentType: 'profile' | 'reading' | 'tips' | 'promotion';
  language: 'ko' | 'en' | 'ja';
  additionalContext?: string;
}

export interface SnsContentResponse {
  caption: string;
  hashtags: string[];
  title?: string; // for YouTube
  script?: string; // for video content
}

@Injectable()
export class AnthropicService {
  private readonly logger = new Logger(AnthropicService.name);
  private client: Anthropic;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('anthropic.apiKey');
    if (!apiKey) {
      this.logger.warn('ANTHROPIC_API_KEY not set — content generation will be skipped');
    } else {
      this.client = new Anthropic({ apiKey });
      this.logger.log('Anthropic client initialized ✅');
    }
  }

  async generateSnsContent(req: SnsContentRequest): Promise<SnsContentResponse> {
    if (!this.client) {
      return this.getFallbackContent(req);
    }

    const model = this.configService.get<string>('anthropic.model');
    const prompt = this.buildPrompt(req);

    try {
      this.logger.log(`Generating ${req.platform} content for ${req.shamanName} (${req.contentType})`);
      const message = await this.client.messages.create({
        model,
        max_tokens: 1024,
        messages: [{ role: 'user', content: prompt }],
      });

      const text = (message.content[0] as any).text;
      return this.parseResponse(text, req.platform);
    } catch (error) {
      this.logger.error(`Anthropic API error: ${error.message}`);
      throw error;
    }
  }

  private buildPrompt(req: SnsContentRequest): string {
    const platformGuides = {
      instagram: '인스타그램 캡션 (최대 2200자, 이모지 포함)',
      tiktok: 'TikTok 캡션 (최대 150자, 짧고 임팩트 있게)',
      youtube_shorts: 'YouTube Shorts 제목(60자 이내) + 설명(500자)',
      threads: 'Threads 게시글 (최대 500자)',
    };

    return `THE SHIN(더신) K-Spiritual 플랫폼의 무속인 SNS 콘텐츠를 생성해주세요.

무속인 정보:
- 이름: ${req.shamanName}
- 전문 분야: ${req.shamanSpecialty}
- 콘텐츠 유형: ${req.contentType}
- 언어: ${req.language}
- 추가 맥락: ${req.additionalContext || '없음'}

플랫폼: ${req.platform} — ${platformGuides[req.platform]}

다음 JSON 형식으로만 응답하세요:
{
  "caption": "캡션 내용",
  "hashtags": ["#해시태그1", "#해시태그2"],
  "title": "제목(YouTube만)",
  "script": "스크립트(영상 콘텐츠용)"
}`;
  }

  private parseResponse(text: string, platform: string): SnsContentResponse {
    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (e) {
      this.logger.warn('Failed to parse JSON response, using raw text');
    }
    return { caption: text, hashtags: ['#더신', '#THESHIN', '#무속', '#KSpiritual'] };
  }

  private getFallbackContent(req: SnsContentRequest): SnsContentResponse {
    return {
      caption: `✨ ${req.shamanName} 무속인과 함께하는 특별한 상담 | THE SHIN(더신)`,
      hashtags: ['#더신', '#THESHIN', '#무속', '#KSpiritual', '#신점', '#사주'],
    };
  }
}
