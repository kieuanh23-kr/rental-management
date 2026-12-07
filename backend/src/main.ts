import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';

import { AppModule } from './app.module';
import { createGlobalValidationPipe } from './common/pipes';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  // Application configuration
  const port =
    configService.getOrThrow<number>('app.port');

  const frontendUrl =
    configService.getOrThrow<string>('app.frontendUrl');

  const apiPrefix =
    configService.getOrThrow<string>('app.apiPrefix');

  const nodeEnv =
    configService.getOrThrow<string>('app.nodeEnv');

  // Global API prefix
  app.setGlobalPrefix(apiPrefix);

  // Cross-Origin Resource Sharing
  app.enableCors({
    origin: frontendUrl,
    methods: [
      'GET',
      'POST',
      'PATCH',
      'DELETE',
      'OPTIONS',
    ],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
    ],
    credentials: false,
  });

  // Global validation
  app.useGlobalPipes(
    createGlobalValidationPipe(),
  );

  // Graceful shutdown
  app.enableShutdownHooks();

  // Start HTTP server
  await app.listen(port, '127.0.0.1');

  logger.log(`Environment: ${nodeEnv}`);
  logger.log(`Frontend origin: ${frontendUrl}`);
  logger.log(
    `Backend URL: http://localhost:${port}/${apiPrefix}`,
  );
}

bootstrap().catch(() => {
  const logger = new Logger('Bootstrap');

  logger.error('Failed to start the Backend application.');

  process.exit(1);
});