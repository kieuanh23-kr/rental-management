
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { AppModule } from './app.module';

import { createGlobalValidationPipe } from './common/pipes';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Global request validation
  app.useGlobalPipes(createGlobalValidationPipe());

  const configService = app.get(ConfigService);

  // API prefix
  app.setGlobalPrefix('api');

  // CORS configuration
  app.enableCors({
    origin: configService.getOrThrow<string>('FRONTEND_URL'),
    credentials: true,
  });

  // Global validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Application port
  const port = Number(configService.getOrThrow<string>('PORT'));

  await app.listen(port, '127.0.0.1');

  console.log(`Backend is running at http://127.0.0.1:${port}/api`);
}

bootstrap();
