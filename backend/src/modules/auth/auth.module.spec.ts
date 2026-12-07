import {
  Controller,
  Get,
  Global,
  Module,
  UseGuards,
} from '@nestjs/common';

import {
  MODULE_METADATA,
} from '@nestjs/common/constants';

import {
  ConfigModule,
} from '@nestjs/config';

import {
  Test,
  TestingModule,
} from '@nestjs/testing';

import {
  JwtModule,
  JwtService,
} from '@nestjs/jwt';

import {
  getDataSourceToken,
  TypeOrmModule,
} from '@nestjs/typeorm';

import {
  Account,
  AuthSession,
} from '../../entities';

import {
  JwtAuthGuard,
} from '../../common/guards/jwt-auth.guard';

import {
  RolesGuard,
} from '../../common/guards/roles.guard';

import { AuthModule } from './auth.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

import {
  PasswordService,
} from './services/password.service';

import {
  AuthSessionService,
} from './services/auth-session.service';

// Controller giả lập thuộc một mô-đun nghiệp vụ khác.
@Controller('test-protected')
class TestProtectedController {
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  getProtectedData() {
    return true;
  }
}

// Mô-đun giả lập tái sử dụng AuthModule.
@Module({
  imports: [AuthModule],
  controllers: [TestProtectedController],
})
class TestConsumerModule {}

describe('AuthModule', () => {
  describe('Module Metadata', () => {
    it('AUTH-MDL-TC-001: registers AuthController', () => {
      const controllers = Reflect.getMetadata(
        MODULE_METADATA.CONTROLLERS,
        AuthModule,
      );

      expect(controllers).toContain(
        AuthController,
      );
    });

    it('AUTH-MDL-TC-002: registers all required providers', () => {
      const providers = Reflect.getMetadata(
        MODULE_METADATA.PROVIDERS,
        AuthModule,
      );

      expect(providers).toEqual(
        expect.arrayContaining([
          AuthService,
          PasswordService,
          AuthSessionService,
          JwtAuthGuard,
          RolesGuard,
        ]),
      );
    });

    it('AUTH-MDL-TC-003: imports required modules', () => {
      const imports = Reflect.getMetadata(
        MODULE_METADATA.IMPORTS,
        AuthModule,
      );

      expect(imports).toContain(
        ConfigModule,
      );

      expect(imports).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            module: TypeOrmModule,
          }),

          expect.objectContaining({
            module: JwtModule,
          }),
        ]),
      );
    });

    it('AUTH-MDL-TC-004: exports reusable authentication dependencies', () => {
      const exports = Reflect.getMetadata(
        MODULE_METADATA.EXPORTS,
        AuthModule,
      );

      expect(exports).toEqual(
        expect.arrayContaining([
          AuthSessionService,
          JwtAuthGuard,
          RolesGuard,
          JwtModule,
          TypeOrmModule,
        ]),
      );
    });
  });

  describe('Dependency Injection', () => {
    let moduleRef: TestingModule;

    const mockAccountRepository = {};

    const mockAuthSessionRepository = {};

    const mockDataSource = {
      entityMetadatas: [],

      options: {
        type: 'postgres',
      },

      getRepository: jest.fn(
        (entity: unknown) => {
          if (entity === Account) {
            return mockAccountRepository;
          }

          if (entity === AuthSession) {
            return mockAuthSessionRepository;
          }

          throw new Error(
            'Unexpected repository request',
          );
        },
      ),
    };

    beforeAll(async () => {
        const mockDataSourceToken =
            getDataSourceToken();

        @Global()
        @Module({
            providers: [
            {
                provide: mockDataSourceToken,
                useValue: mockDataSource,
            },
            ],

            exports: [
            mockDataSourceToken,
            ],
        })
        class MockDatabaseModule {}

        moduleRef = await Test.createTestingModule({
            imports: [
            ConfigModule.forRoot({
                isGlobal: true,
                ignoreEnvFile: true,

                load: [
                () => ({
                    app: {
                    bcryptRounds: 4,
                    },

                    auth: {
                    jwtSecret: 'a'.repeat(64),
                    jwtExpiresIn: 86400,
                    },
                }),
                ],
            }),

            MockDatabaseModule,

            TestConsumerModule,
            ],
        }).compile();
        });

    afterAll(async () => {
      await moduleRef?.close();
    });

    it('AUTH-MDL-TC-005: resolves AuthController', () => {
      expect(
        moduleRef.get(AuthController),
      ).toBeInstanceOf(AuthController);
    });

    it('AUTH-MDL-TC-006: resolves AuthService', () => {
      expect(
        moduleRef.get(AuthService),
      ).toBeInstanceOf(AuthService);
    });

    it('AUTH-MDL-TC-007: resolves PasswordService', () => {
      expect(
        moduleRef.get(PasswordService),
      ).toBeInstanceOf(PasswordService);
    });

    it('AUTH-MDL-TC-008: resolves AuthSessionService', () => {
      expect(
        moduleRef.get(AuthSessionService),
      ).toBeInstanceOf(AuthSessionService);
    });

    it('AUTH-MDL-TC-009: resolves JwtService', () => {
      expect(
        moduleRef.get(JwtService),
      ).toBeInstanceOf(JwtService);
    });

    it('AUTH-MDL-TC-010: resolves authentication and authorization guards', () => {
      expect(
        moduleRef.get(JwtAuthGuard),
      ).toBeInstanceOf(JwtAuthGuard);

      expect(
        moduleRef.get(RolesGuard),
      ).toBeInstanceOf(RolesGuard);
    });

    it('AUTH-MDL-TC-011: resolves controller in consumer module', () => {
      expect(
        moduleRef.get(TestProtectedController),
      ).toBeInstanceOf(
        TestProtectedController,
      );
    });
  });
});