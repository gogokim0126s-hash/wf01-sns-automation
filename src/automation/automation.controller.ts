import { Controller, Get, Post, Logger, HttpCode } from '@nestjs/common';
import { AutomationService } from './automation.service';

@Controller('automation')
export class AutomationController {
  private readonly logger = new Logger(AutomationController.name);

  constructor(private readonly automationService: AutomationService) {}

  @Get('status')
  getStatus() {
    return this.automationService.getStatus();
  }

  @Post('trigger')
  @HttpCode(200)
  async trigger() {
    this.logger.log('Manual trigger via REST API');
    return this.automationService.triggerManually();
  }

  @Get('health')
  health() {
    return { status: 'ok', service: 'wf01-sns-automation', timestamp: new Date().toISOString() };
  }
}
