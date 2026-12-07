import { Module } from '@nestjs/common';

import {
  ConfigModule,
  ConfigService,
} from '@nestjs/config';

import { JwtModule } from '@nestjs/jwt';

import { TypeOrmModule } from '@nestjs/typeorm';

import {
  Account,
  AuthSession,
} from '../../entities';

import {
  AUTH_JWT_ALGORITHM,
} from '../../common/constants';

import {
  JwtAuthGuard,
} from '../../common/guards/jwt-auth.guard';

import {
  RolesGuard,
} from '../../common/guards/roles.guard';

import { AuthController } from './auth.controller';

import { AuthService } from './auth.service';

import {
  PasswordService,
} from './services/password.service';

import {
  AuthSessionService,
} from './services/auth-session.service';

@Module({
  imports: [
    ConfigModule,

    TypeOrmModule.forFeature([
      Account,
      AuthSession,
    ]),

    JwtModule.registerAsync({
      imports: [
        ConfigModule,
      ],

      inject: [
        ConfigService,
      ],

      useFactory: (
        configService: ConfigService,
      ) => ({
        secret:
          configService.getOrThrow<string>(
            'auth.jwtSecret',
          ),

        signOptions: {
          algorithm: AUTH_JWT_ALGORITHM,
        },

        verifyOptions: {
          algorithms: [
            AUTH_JWT_ALGORITHM,
          ],
        },
      }),
    }),
  ],

  controllers: [
    AuthController,
  ],

  providers: [
    AuthService,
    PasswordService,
    AuthSessionService,
    JwtAuthGuard,
    RolesGuard,
  ],

  exports: [
    AuthSessionService,
    JwtAuthGuard,
    RolesGuard,
    JwtModule,
    TypeOrmModule,
  ],
})
export class AuthModule {}