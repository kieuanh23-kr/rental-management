
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import {
  appConfig,
  databaseConfig,
  authConfig,
  envValidationSchema,
} from './config';

import { ALL_ENTITIES } from './entities';

import {
  APP_INTERCEPTOR,
  APP_FILTER,
} from '@nestjs/core';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

import { ResponseInterceptor } from './common/interceptors/response.interceptor';

import { HealthModule } from './modules/health/health.module';

import { AuthModule } from './modules/auth/auth.module';

import { PostModule } from './modules/post/post.module';

import { CatalogModule } from './modules/catalog/catalog.module';

import { ImageModule } from './modules/image/image.module';

import { ModerationModule } from './modules/moderation/moderation.module';

@Module({
  imports: [
    // Environment configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      load: [appConfig, databaseConfig, authConfig],
      validationSchema: envValidationSchema,
      validationOptions: {
        allowUnknown: true,
        abortEarly: false,
      },
      cache: true,
    }),

    // PostgreSQL connection
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],

      useFactory: (configService: ConfigService) => ({
        type: 'postgres',

        host: configService.getOrThrow<string>('database.host'),
        port: configService.getOrThrow<number>('database.port'),
        username: configService.getOrThrow<string>('database.username'),
        password: configService.getOrThrow<string>('database.password'),
        database: configService.getOrThrow<string>('database.database'),

        entities: ALL_ENTITIES,

        synchronize:
          configService.getOrThrow<boolean>('database.synchronize'),

        logging:
          configService.getOrThrow<boolean>('database.logging'),
      }),
    }),

    HealthModule,
    AuthModule,
    PostModule,
    ModerationModule,
    CatalogModule,
    ImageModule,
  ],

  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
  ],
})
export class AppModule {}
