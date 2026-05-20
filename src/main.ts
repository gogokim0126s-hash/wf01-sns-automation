import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  app.enableCors();
  app.setGlobalPrefix('api');

  const port = process.env.PORT || 3000;
  await app.listen(port);
  logger.log(`🚀 WF-01 SNS Automation running on port ${port}`);
  logger.log(`📋 Health: http://localhost:${port}/api/automation/health`);
  logger.log(`⚡ Manual trigger: POST http://localhost:${port}/api/automation/trigger`);
}

bootstrap();
