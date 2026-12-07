import {
  ConflictException,
} from '@nestjs/common';

import {
  Test,
  TestingModule,
} from '@nestjs/testing';

import {
  getRepositoryToken,
} from '@nestjs/typeorm';

import {
  QueryFailedError,
} from 'typeorm';

import { Account } from '../../entities';

import {
  AccountRole,
  AccountStatus,
  AccountPurpose,
} from '../../common/enums';

import { AuthService } from './auth.service';

import { RegisterDto } from './dto/register.dto';

import {
  PasswordService,
} from './services/password.service';

import {
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import { JwtService } from '@nestjs/jwt';

import { LoginDto } from './dto/login.dto';

import { AdminLoginDto } from './dto/admin-login.dto';

import {
  AuthSessionService,
} from './services/auth-session.service';

import {
  AuthenticatedUser,
} from '../../common/interfaces/authenticated-user.interface';

describe('AuthService', () => {
  let service: AuthService;
  let moduleRef: TestingModule;

const mockQueryBuilder = {
  addSelect: jest.fn(),
  where: jest.fn(),
  andWhere: jest.fn(),
  getOne: jest.fn(),
};

  const mockAccountRepository = {
    createQueryBuilder: jest.fn(),
    findOneBy: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockPasswordService = {
    hash: jest.fn(),
    compare: jest.fn(),
  };

  const mockAuthSessionService = {
    createSession: jest.fn(),
    findActiveSession: jest.fn(),
    revokeSession: jest.fn(),
    revokeAllSessions: jest.fn(),
  };

  const mockJwtService = {
    signAsync: jest.fn(),
  };

  const mockJwtSecret = 'a'.repeat(64);

  const mockConfigService = {
    getOrThrow: jest.fn(),
  };

  const mockPasswordHash =
    '$2b$12$mockPasswordHash';

  const createDto = (): RegisterDto => ({
    fullName: 'Nguyen Van A',
    email: 'user@example.com',
    phone: '0912345678',
    password: 'Rental@123',
    confirmPassword: 'Rental@123',
    purpose: AccountPurpose.FIND_RENTAL,
  });

  const createUniqueError = (
    constraint: string,
  ): QueryFailedError => {
    const driverError = Object.assign(
      new Error('Unique violation'),
      {
        code: '23505',
        constraint,
      },
    );

    return new QueryFailedError(
      'INSERT INTO accounts',
      [],
      driverError,
    );
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    mockAccountRepository
      .createQueryBuilder
      .mockReturnValue(mockQueryBuilder);

    mockQueryBuilder.where.mockReturnValue(
      mockQueryBuilder,
    );

    mockQueryBuilder.addSelect.mockReturnValue(
  mockQueryBuilder,
);

mockQueryBuilder.andWhere.mockReturnValue(
  mockQueryBuilder,
);

mockPasswordService.compare.mockResolvedValue(
  true,
);

mockAuthSessionService.createSession
  .mockImplementation(
    async (accountId, expiresAt) => ({
      id: '101',
      accountId,
      expiresAt,
      revokedAt: null,
      createdAt: new Date(),
    }),
  );

mockAuthSessionService.revokeSession
  .mockResolvedValue(true);

mockJwtService.signAsync.mockResolvedValue(
  'mock-access-token',
);

mockConfigService.getOrThrow.mockImplementation(
  (key: string) => {
    switch (key) {
      case 'auth.jwtSecret':
        return mockJwtSecret;

      case 'auth.jwtExpiresIn':
        return 86400;

      default:
        throw new Error(
          `Missing configuration: ${key}`,
        );
    }
  },
);

    mockQueryBuilder.getOne.mockResolvedValue(
      null,
    );

    mockAccountRepository
      .findOneBy
      .mockResolvedValue(null);

    mockPasswordService.hash.mockResolvedValue(
      mockPasswordHash,
    );

    mockAccountRepository
      .create
      .mockImplementation(
        (data) => ({ ...data }),
      );

    mockAccountRepository
      .save
      .mockImplementation(
        async (data) => ({
          ...data,
          id: '2',
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      );

    moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: getRepositoryToken(Account),
          useValue: mockAccountRepository,
        },
        {
          provide: PasswordService,
          useValue: mockPasswordService,
        },
        {
          provide: AuthSessionService,
          useValue: mockAuthSessionService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = moduleRef.get<AuthService>(
      AuthService,
    );
  });

  afterEach(async () => {
    jest.useRealTimers();
    jest.restoreAllMocks();

    await moduleRef.close();
  });

  it('REG-TC-001: initializes AuthService', () => {
    expect(service).toBeDefined();
  });

  it('REG-TC-002: registers a valid user', async () => {
    const result = await service.register(
      createDto(),
    );

    expect(result).toEqual({
      id: '2',
      role: AccountRole.USER,
      status: AccountStatus.ACTIVE,
      isEmailVerified: false,
    });

    expect(mockAccountRepository.save)
      .toHaveBeenCalledTimes(1);
  });

  it('REG-TC-003: normalizes email', async () => {
    const dto = {
      ...createDto(),
      email: '  User@Example.com  ',
    };

    await service.register(dto);

    expect(mockQueryBuilder.where)
      .toHaveBeenCalledWith(
        'LOWER(account.email) = :email',
        {
          email: 'user@example.com',
        },
      );

    expect(mockAccountRepository.create)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'user@example.com',
        }),
      );
  });

  it('REG-TC-004: trims full name', async () => {
    await service.register({
      ...createDto(),
      fullName: '  Nguyen Van A  ',
    });

    expect(mockAccountRepository.create)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          fullName: 'Nguyen Van A',
        }),
      );
  });

  it('REG-TC-005: stores null when Zalo is omitted', async () => {
    await service.register(createDto());

    expect(mockAccountRepository.create)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          zaloPhone: null,
        }),
      );
  });

  it('REG-TC-006: stores the provided Zalo phone', async () => {
    await service.register({
      ...createDto(),
      zaloPhone: '0987654321',
    });

    expect(mockAccountRepository.create)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          zaloPhone: '0987654321',
        }),
      );
  });

  it('REG-TC-007: rejects duplicate email', async () => {
    mockQueryBuilder.getOne.mockResolvedValue({
      id: '10',
    });

    await expect(
      service.register(createDto()),
    ).rejects.toThrow(
      'Email đã được sử dụng.',
    );

    expect(mockPasswordService.hash)
      .not.toHaveBeenCalled();

    expect(mockAccountRepository.save)
      .not.toHaveBeenCalled();
  });

  it('REG-TC-008: rejects duplicate phone', async () => {
    mockAccountRepository
      .findOneBy
      .mockResolvedValue({
        id: '10',
      });

    await expect(
      service.register(createDto()),
    ).rejects.toThrow(
      'Số điện thoại đã được sử dụng.',
    );

    expect(mockPasswordService.hash)
      .not.toHaveBeenCalled();

    expect(mockAccountRepository.save)
      .not.toHaveBeenCalled();
  });

  it('REG-TC-009: hashes the password before saving', async () => {
    const dto = createDto();

    await service.register(dto);

    expect(mockPasswordService.hash)
      .toHaveBeenCalledWith(dto.password);

    expect(mockAccountRepository.create)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          passwordHash: mockPasswordHash,
        }),
      );
  });

  it('REG-TC-010: assigns USER role and ACTIVE status', async () => {
    await service.register(createDto());

    expect(mockAccountRepository.create)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          role: AccountRole.USER,
          status: AccountStatus.ACTIVE,
          username: null,
          lockReason: null,
        }),
      );
  });

  it('REG-TC-011: creates an unverified account', async () => {
    await service.register(createDto());

    expect(mockAccountRepository.create)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          isEmailVerified: false,
        }),
      );
  });

  it('REG-TC-012: excludes sensitive data from response', async () => {
    const result = await service.register(
      createDto(),
    );

    expect(Object.keys(result).sort())
      .toEqual([
        'id',
        'isEmailVerified',
        'role',
        'status',
      ]);

    expect(result).not.toHaveProperty(
      'password',
    );

    expect(result).not.toHaveProperty(
      'passwordHash',
    );

    expect(result).not.toHaveProperty(
      'confirmPassword',
    );

    expect(result).not.toHaveProperty(
      'accessToken',
    );

    expect(result).not.toHaveProperty(
      'sessionId',
    );
  });

  it.each([
    [
      'REG-TC-013',
      AccountPurpose.FIND_RENTAL,
    ],
    [
      'REG-TC-014',
      AccountPurpose.RENT_OUT,
    ],
    [
      'REG-TC-015',
      AccountPurpose.BOTH,
    ],
  ] as const)(
    '%s: stores account purpose %s',
    async (_testCaseId, purpose) => {
      await service.register({
        ...createDto(),
        purpose,
      });

      expect(mockAccountRepository.create)
        .toHaveBeenCalledWith(
          expect.objectContaining({
            purpose,
            role: AccountRole.USER,
          }),
        );
    },
  );

  it('REG-TC-016: handles database email conflict', async () => {
    mockAccountRepository.save.mockRejectedValue(
      createUniqueError(
        'uq_accounts_email_ci',
      ),
    );

    await expect(
      service.register(createDto()),
    ).rejects.toMatchObject({
      message: 'Email đã được sử dụng.',
      status: 409,
    });
  });

  it('REG-TC-017: handles database phone conflict', async () => {
    mockAccountRepository.save.mockRejectedValue(
      createUniqueError(
        'UQ_41704a57004fc60242d7996bd85',
      ),
    );

    await expect(
      service.register(createDto()),
    ).rejects.toMatchObject({
      message: 'Số điện thoại đã được sử dụng.',
      status: 409,
    });
  });

  it('REG-TC-018: propagates unexpected database errors', async () => {
    mockAccountRepository.save.mockRejectedValue(
      new Error('Database unavailable'),
    );

    await expect(
      service.register(createDto()),
    ).rejects.toThrow(
      'Database unavailable',
    );
  });

  it('REG-TC-019: does not save when password hashing fails', async () => {
    mockPasswordService.hash.mockRejectedValue(
      new Error('Hashing failed'),
    );

    await expect(
      service.register(createDto()),
    ).rejects.toThrow('Hashing failed');

    expect(mockAccountRepository.create)
      .not.toHaveBeenCalled();

    expect(mockAccountRepository.save)
      .not.toHaveBeenCalled();
  });

  it('REG-TC-020: propagates unknown unique violations', async () => {
    const error = createUniqueError(
      'unknown_constraint',

    );

    mockAccountRepository.save.mockRejectedValue(
      error,
    );

    await expect(
      service.register(createDto()),
    ).rejects.toBe(error);
  });

  describe('User Login', () => {
    const createLoginDto = (): LoginDto => ({
      email: 'user@example.com',
      password: 'Rental@123',
    });

    const createUserAccount = (
      overrides: Partial<Account> = {},
    ): Account => ({
      id: '2',
      email: 'user@example.com',
      username: null,
      passwordHash: mockPasswordHash,
      fullName: 'Nguyen Van A',
      phone: '0912345678',
      zaloPhone: null,
      purpose: AccountPurpose.FIND_RENTAL,
      role: AccountRole.USER,
      status: AccountStatus.ACTIVE,
      isEmailVerified: false,
      lockReason: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    });

    beforeEach(() => {
      mockQueryBuilder.getOne.mockResolvedValue(
        createUserAccount(),
      );
    });

    it('LGN-TC-001: logs in successfully', async () => {
      const result = await service.login(
        createLoginDto(),
      );

      expect(result.accessToken).toBe(
        'mock-access-token',
      );

      expect(result.account.id).toBe('2');

      expect(result.account.role).toBe(
        AccountRole.USER,
      );
    });

    it('LGN-TC-002: normalizes email', async () => {
      await service.login({
        ...createLoginDto(),
        email: '  User@Example.com  ',
      });

      expect(mockQueryBuilder.where)
        .toHaveBeenCalledWith(
          'LOWER(account.email) = :email',
          { email: 'user@example.com' },
        );
    });

    it('LGN-TC-003: explicitly selects password hash', async () => {
      await service.login(createLoginDto());

      expect(mockQueryBuilder.addSelect)
        .toHaveBeenCalledWith(
          'account.passwordHash',
        );
    });

    it('LGN-TC-004: restricts login to USER accounts', async () => {
      await service.login(createLoginDto());

      expect(mockQueryBuilder.andWhere)
        .toHaveBeenCalledWith(
          'account.role = :role',
          { role: AccountRole.USER },
        );
    });

    it('LGN-TC-005: rejects an unknown email', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(
        null,
      );

      await expect(
        service.login(createLoginDto()),
      ).rejects.toBeInstanceOf(
        UnauthorizedException,
      );

      expect(mockAuthSessionService.createSession)
        .not.toHaveBeenCalled();

      expect(mockJwtService.signAsync)
        .not.toHaveBeenCalled();
    });

    it('LGN-TC-006: rejects an incorrect password', async () => {
      mockPasswordService.compare
        .mockResolvedValue(false);

      await expect(
        service.login(createLoginDto()),
      ).rejects.toThrow(
        'Email hoặc mật khẩu không chính xác.',
      );

      expect(mockAuthSessionService.createSession)
        .not.toHaveBeenCalled();

      expect(mockJwtService.signAsync)
        .not.toHaveBeenCalled();
    });

    it('LGN-TC-007: rejects a locked account', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(
        createUserAccount({
          status: AccountStatus.LOCKED,
          lockReason: 'Test lock reason',
        }),
      );

      await expect(
        service.login(createLoginDto()),
      ).rejects.toBeInstanceOf(
        ForbiddenException,
      );

      expect(mockAuthSessionService.createSession)
        .not.toHaveBeenCalled();

      expect(mockJwtService.signAsync)
        .not.toHaveBeenCalled();
    });

    it('LGN-TC-008: allows unverified email in BTL', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(
        createUserAccount({
          isEmailVerified: false,
        }),
      );

      const result = await service.login(
        createLoginDto(),
      );

      expect(result.account.isEmailVerified)
        .toBe(false);

      expect(result.accessToken).toBeDefined();
    });

    it('LGN-TC-009: allows verified email', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(
        createUserAccount({
          isEmailVerified: true,
        }),
      );

      const result = await service.login(
        createLoginDto(),
      );

      expect(result.account.isEmailVerified)
        .toBe(true);
    });

    it('LGN-TC-010: compares the submitted password', async () => {
      const dto = createLoginDto();

      await service.login(dto);

      expect(mockPasswordService.compare)
        .toHaveBeenCalledWith(
          dto.password,
          mockPasswordHash,
        );
    });

    it('LGN-TC-011: creates a session for the correct account', async () => {
      await service.login(createLoginDto());

      expect(mockAuthSessionService.createSession)
        .toHaveBeenCalledWith(
          '2',
          expect.any(Date),
        );

      expect(mockAuthSessionService.createSession)
        .toHaveBeenCalledTimes(1);
    });

    it('LGN-TC-012: creates the correct JWT payload', async () => {
      await service.login(createLoginDto());

      expect(mockJwtService.signAsync)
        .toHaveBeenCalledWith(
          expect.objectContaining({
            sub: '2',
            sid: '101',
            role: AccountRole.USER,
            iat: expect.any(Number),
            exp: expect.any(Number),
          }),
          expect.any(Object),
        );
    });

    it('LGN-TC-013: signs JWT using configured secret and HS256', async () => {
      await service.login(createLoginDto());

      expect(mockJwtService.signAsync)
        .toHaveBeenCalledWith(
          expect.any(Object),
          {
            secret: mockJwtSecret,
            algorithm: 'HS256',
          },
        );
    });

    it('LGN-TC-014: synchronizes JWT and session expiration', async () => {
      const now = new Date(
        '2026-12-05T01:00:00.000Z',
      );

      jest.useFakeTimers().setSystemTime(now);

      const issuedAt =
        Math.floor(now.getTime() / 1000);

      const expectedExp = issuedAt + 86400;

      await service.login(createLoginDto());

      expect(mockAuthSessionService.createSession)
        .toHaveBeenCalledWith(
          '2',
          new Date(expectedExp * 1000),
        );

      expect(mockJwtService.signAsync)
        .toHaveBeenCalledWith(
          expect.objectContaining({
            iat: issuedAt,
            exp: expectedExp,
          }),
          expect.any(Object),
        );
    });

    it('LGN-TC-015: returns the configured expiration', async () => {
      const result = await service.login(
        createLoginDto(),
      );

      expect(result.expiresIn).toBe(86400);
    });

    it('LGN-TC-016: returns Bearer token type', async () => {
      const result = await service.login(
        createLoginDto(),
      );

      expect(result.tokenType).toBe('Bearer');
    });

    it('LGN-TC-017: excludes sensitive account data', async () => {
      const result = await service.login(
        createLoginDto(),
      );

      expect(Object.keys(result).sort())
        .toEqual([
          'accessToken',
          'account',
          'expiresIn',
          'tokenType',
        ]);

      expect(Object.keys(result.account).sort())
        .toEqual([
          'email',
          'fullName',
          'id',
          'isEmailVerified',
          'purpose',
          'role',
          'status',
          'username',
        ]);

      expect(result.account)
        .not.toHaveProperty('passwordHash');

      expect(result.account)
        .not.toHaveProperty('password');

      expect(result.account)
        .not.toHaveProperty('lockReason');

      const payload =
        mockJwtService.signAsync.mock.calls[0][0];

      expect(Object.keys(payload).sort())
        .toEqual([
          'exp',
          'iat',
          'role',
          'sid',
          'sub',
        ]);
    });

    it('LGN-TC-018: does not sign JWT when session creation fails', async () => {
      mockAuthSessionService.createSession
        .mockRejectedValue(
          new Error('Session creation failed'),
        );

      await expect(
        service.login(createLoginDto()),
      ).rejects.toThrow(
        'Session creation failed',
      );

      expect(mockJwtService.signAsync)
        .not.toHaveBeenCalled();
    });

    it('LGN-TC-019: revokes session when JWT signing fails', async () => {
      const error = new Error(
        'JWT signing failed',
      );

      mockJwtService.signAsync
        .mockRejectedValue(error);

      await expect(
        service.login(createLoginDto()),
      ).rejects.toBe(error);

      expect(mockAuthSessionService.revokeSession)
        .toHaveBeenCalledWith(
          '101',
          '2',
        );
    });

    it('LGN-TC-020: preserves signing error when revocation also fails', async () => {
      const signingError = new Error(
        'JWT signing failed',
      );

      mockJwtService.signAsync
        .mockRejectedValue(signingError);

      mockAuthSessionService.revokeSession
        .mockRejectedValue(
          new Error('Revocation failed'),
        );

      await expect(
        service.login(createLoginDto()),
      ).rejects.toBe(signingError);
    });

    it('LGN-TC-021: propagates database query errors', async () => {
      mockQueryBuilder.getOne.mockRejectedValue(
        new Error('Database unavailable'),
      );

      await expect(
        service.login(createLoginDto()),
      ).rejects.toThrow(
        'Database unavailable',
      );

      expect(mockAuthSessionService.createSession)
        .not.toHaveBeenCalled();
    });

    it('LGN-TC-022: propagates password comparison errors', async () => {
      mockPasswordService.compare
        .mockRejectedValue(
          new Error('Password comparison failed'),
        );

      await expect(
        service.login(createLoginDto()),
      ).rejects.toThrow(
        'Password comparison failed',
      );

      expect(mockAuthSessionService.createSession)
        .not.toHaveBeenCalled();
    });

    it('LGN-TC-023: rejects missing JWT configuration', async () => {
      mockConfigService.getOrThrow
        .mockImplementation((key: string) => {
          if (key === 'auth.jwtExpiresIn') {
            return 86400;
          }

          throw new Error(
            'Missing JWT configuration',
          );
        });

      await expect(
        service.login(createLoginDto()),
      ).rejects.toThrow(
        'Missing JWT configuration',
      );

      expect(mockAuthSessionService.createSession)
        .not.toHaveBeenCalled();

      expect(mockJwtService.signAsync)
        .not.toHaveBeenCalled();
    });

    it('LGN-TC-024: respects custom JWT expiration', async () => {
      const now = new Date(
        '2026-12-05T01:00:00.000Z',
      );

      jest.useFakeTimers().setSystemTime(now);

      mockConfigService.getOrThrow
        .mockImplementation((key: string) => {
          switch (key) {
            case 'auth.jwtSecret':
              return mockJwtSecret;

            case 'auth.jwtExpiresIn':
              return 3600;

            default:
              throw new Error(
                `Missing configuration: ${key}`,
              );
          }
        });

      const result = await service.login(
        createLoginDto(),
      );

      expect(result.expiresIn).toBe(3600);

      expect(mockAuthSessionService.createSession)
        .toHaveBeenCalledWith(
          '2',
          new Date(now.getTime() + 3600000),
        );

      expect(mockJwtService.signAsync)
        .toHaveBeenCalledWith(
          expect.objectContaining({
            exp:
              Math.floor(now.getTime() / 1000)
              + 3600,
          }),
          expect.any(Object),
        );
    });
  });

  describe('Admin Login', () => {
    const createAdminLoginDto = (): AdminLoginDto => ({
      username: 'admin',
      password: 'Admin@123',
    });

    const createAdminAccount = (
      overrides: Partial<Account> = {},
    ): Account => ({
      id: '1',
      email: null,
      username: 'admin',
      passwordHash: mockPasswordHash,
      fullName: null,
      phone: null,
      zaloPhone: null,
      purpose: null,
      role: AccountRole.ADMIN,
      status: AccountStatus.ACTIVE,
      isEmailVerified: null,
      lockReason: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    });

    beforeEach(() => {
      mockQueryBuilder.getOne.mockResolvedValue(
        createAdminAccount(),
      );
    });

    it('ADM-TC-001: logs in successfully', async () => {
      const result = await service.adminLogin(
        createAdminLoginDto(),
      );

      expect(result.accessToken).toBe(
        'mock-access-token',
      );

      expect(result.account.id).toBe('1');

      expect(result.account.role).toBe(
        AccountRole.ADMIN,
      );

      expect(result.tokenType).toBe('Bearer');

      expect(result.expiresIn).toBe(86400);
    });

    it('ADM-TC-002: trims username', async () => {
      await service.adminLogin({
        ...createAdminLoginDto(),
        username: '  admin  ',
      });

      expect(mockQueryBuilder.where)
        .toHaveBeenCalledWith(
          'account.username = :username',
          { username: 'admin' },
        );
    });

    it('ADM-TC-003: preserves username case', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(
        null,
      );

      await expect(
        service.adminLogin({
          ...createAdminLoginDto(),
          username: 'ADMIN',
        }),
      ).rejects.toBeInstanceOf(
        UnauthorizedException,
      );

      expect(mockQueryBuilder.where)
        .toHaveBeenCalledWith(
          'account.username = :username',
          { username: 'ADMIN' },
        );
    });

    it('ADM-TC-004: explicitly selects password hash', async () => {
      await service.adminLogin(
        createAdminLoginDto(),
      );

      expect(mockQueryBuilder.addSelect)
        .toHaveBeenCalledWith(
          'account.passwordHash',
        );
    });

    it('ADM-TC-005: restricts login to ADMIN accounts', async () => {
      await service.adminLogin(
        createAdminLoginDto(),
      );

      expect(mockQueryBuilder.andWhere)
        .toHaveBeenCalledWith(
          'account.role = :role',
          { role: AccountRole.ADMIN },
        );
    });

    it('ADM-TC-006: rejects unknown username', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(
        null,
      );

      await expect(
        service.adminLogin(
          createAdminLoginDto(),
        ),
      ).rejects.toBeInstanceOf(
        UnauthorizedException,
      );

      expect(mockPasswordService.compare)
        .not.toHaveBeenCalled();

      expect(mockAuthSessionService.createSession)
        .not.toHaveBeenCalled();

      expect(mockJwtService.signAsync)
        .not.toHaveBeenCalled();
    });

    it('ADM-TC-007: rejects incorrect password', async () => {
      mockPasswordService.compare
        .mockResolvedValue(false);

      await expect(
        service.adminLogin(
          createAdminLoginDto(),
        ),
      ).rejects.toThrow(
        'Tên đăng nhập hoặc mật khẩu không chính xác.',
      );

      expect(mockAuthSessionService.createSession)
        .not.toHaveBeenCalled();

      expect(mockJwtService.signAsync)
        .not.toHaveBeenCalled();
    });

    it('ADM-TC-008: rejects when no ADMIN account matches', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(
        null,
      );

      await expect(
        service.adminLogin({
          username: 'user@example.com',
          password: 'Rental@123',
        }),
      ).rejects.toBeInstanceOf(
        UnauthorizedException,
      );

      expect(mockQueryBuilder.andWhere)
        .toHaveBeenCalledWith(
          'account.role = :role',
          { role: AccountRole.ADMIN },
        );

      expect(mockAuthSessionService.createSession)
        .not.toHaveBeenCalled();
    });

    it('ADM-TC-009: rejects non-active account', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(
        createAdminAccount({
          status: AccountStatus.LOCKED,
          lockReason: 'Invalid test state',
        }),
      );

      await expect(
        service.adminLogin(
          createAdminLoginDto(),
        ),
      ).rejects.toBeInstanceOf(
        ForbiddenException,
      );

      expect(mockAuthSessionService.createSession)
        .not.toHaveBeenCalled();

      expect(mockJwtService.signAsync)
        .not.toHaveBeenCalled();
    });

    it('ADM-TC-010: compares submitted password', async () => {
      const dto = createAdminLoginDto();

      await service.adminLogin(dto);

      expect(mockPasswordService.compare)
        .toHaveBeenCalledWith(
          dto.password,
          mockPasswordHash,
        );
    });

    it('ADM-TC-011: creates session for Admin account', async () => {
      await service.adminLogin(
        createAdminLoginDto(),
      );

      expect(mockAuthSessionService.createSession)
        .toHaveBeenCalledWith(
          '1',
          expect.any(Date),
        );

      expect(mockAuthSessionService.createSession)
        .toHaveBeenCalledTimes(1);
    });

    it('ADM-TC-012: creates JWT with ADMIN role', async () => {
      await service.adminLogin(
        createAdminLoginDto(),
      );

      expect(mockJwtService.signAsync)
        .toHaveBeenCalledWith(
          expect.objectContaining({
            sub: '1',
            sid: '101',
            role: AccountRole.ADMIN,
            iat: expect.any(Number),
            exp: expect.any(Number),
          }),
          {
            secret: mockJwtSecret,
            algorithm: 'HS256',
          },
        );
    });

    it('ADM-TC-013: synchronizes JWT and session expiration', async () => {
      const now = new Date(
        '2026-12-05T01:00:00.000Z',
      );

      jest.useFakeTimers().setSystemTime(now);

      const issuedAt =
        Math.floor(now.getTime() / 1000);

      const expectedExp = issuedAt + 86400;

      await service.adminLogin(
        createAdminLoginDto(),
      );

      expect(mockAuthSessionService.createSession)
        .toHaveBeenCalledWith(
          '1',
          new Date(expectedExp * 1000),
        );

      expect(mockJwtService.signAsync)
        .toHaveBeenCalledWith(
          expect.objectContaining({
            iat: issuedAt,
            exp: expectedExp,
          }),
          expect.any(Object),
        );
    });

    it('ADM-TC-014: returns correct Admin response', async () => {
      const result = await service.adminLogin(
        createAdminLoginDto(),
      );

      expect(result.account).toEqual({
        id: '1',
        email: null,
        username: 'admin',
        fullName: null,
        purpose: null,
        role: AccountRole.ADMIN,
        status: AccountStatus.ACTIVE,
        isEmailVerified: null,
      });
    });

    it('ADM-TC-015: excludes sensitive account data', async () => {
      const result = await service.adminLogin(
        createAdminLoginDto(),
      );

      expect(result.account)
        .not.toHaveProperty('passwordHash');

      expect(result.account)
        .not.toHaveProperty('password');

      expect(result.account)
        .not.toHaveProperty('lockReason');

      const payload =
        mockJwtService.signAsync.mock.calls[0][0];

      expect(Object.keys(payload).sort())
        .toEqual([
          'exp',
          'iat',
          'role',
          'sid',
          'sub',
        ]);
    });

    it('ADM-TC-016: does not sign JWT when session creation fails', async () => {
      mockAuthSessionService.createSession
        .mockRejectedValue(
          new Error('Session creation failed'),
        );

      await expect(
        service.adminLogin(
          createAdminLoginDto(),
        ),
      ).rejects.toThrow(
        'Session creation failed',
      );

      expect(mockJwtService.signAsync)
        .not.toHaveBeenCalled();
    });

    it('ADM-TC-017: revokes session when JWT signing fails', async () => {
      const error = new Error(
        'JWT signing failed',
      );

      mockJwtService.signAsync
        .mockRejectedValue(error);

      await expect(
        service.adminLogin(
          createAdminLoginDto(),
        ),
      ).rejects.toBe(error);

      expect(mockAuthSessionService.revokeSession)
        .toHaveBeenCalledWith(
          '101',
          '1',
        );
    });

    it('ADM-TC-018: propagates database query errors', async () => {
      mockQueryBuilder.getOne.mockRejectedValue(
        new Error('Database unavailable'),
      );

      await expect(
        service.adminLogin(
          createAdminLoginDto(),
        ),
      ).rejects.toThrow(
        'Database unavailable',
      );

      expect(mockAuthSessionService.createSession)
        .not.toHaveBeenCalled();

      expect(mockJwtService.signAsync)
        .not.toHaveBeenCalled();
    });
  });

  describe('Logout', () => {
    const createAuthenticatedUser = (
      overrides: Partial<AuthenticatedUser> = {},
    ): AuthenticatedUser => ({
      accountId: '2',
      sessionId: '101',
      role: AccountRole.USER,
      ...overrides,
    });

    it('LGT-TC-001: logs out USER successfully', async () => {
      const user = createAuthenticatedUser();

      await expect(
        service.logout(user),
      ).resolves.toBeUndefined();
    });

    it('LGT-TC-002: logs out ADMIN successfully', async () => {
      const admin = createAuthenticatedUser({
        accountId: '1',
        sessionId: '102',
        role: AccountRole.ADMIN,
      });

      await expect(
        service.logout(admin),
      ).resolves.toBeUndefined();

      expect(
        mockAuthSessionService.revokeSession,
      ).toHaveBeenCalledWith(
        '102',
        '1',
      );
    });

    it('LGT-TC-003: revokes the correct session and account', async () => {
      const user = createAuthenticatedUser();

      await service.logout(user);

      expect(
        mockAuthSessionService.revokeSession,
      ).toHaveBeenCalledWith(
        '101',
        '2',
      );
    });

    it('LGT-TC-004: revokes the current session only once', async () => {
      const user = createAuthenticatedUser();

      await service.logout(user);

      expect(
        mockAuthSessionService.revokeSession,
      ).toHaveBeenCalledTimes(1);
    });

    it('LGT-TC-005: does not revoke all account sessions', async () => {
      const user = createAuthenticatedUser();

      await service.logout(user);

      expect(
        mockAuthSessionService.revokeAllSessions,
      ).not.toHaveBeenCalled();
    });

    it('LGT-TC-006: rejects unsuccessful session revocation', async () => {
      mockAuthSessionService.revokeSession
        .mockResolvedValue(false);

      const user = createAuthenticatedUser();

      await expect(
        service.logout(user),
      ).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });

    it('LGT-TC-007: returns the expected invalid-session message', async () => {
      mockAuthSessionService.revokeSession
        .mockResolvedValue(false);

      const user = createAuthenticatedUser();

      await expect(
        service.logout(user),
      ).rejects.toThrow(
        'Phiên xác thực không hợp lệ hoặc đã hết hiệu lực.',
      );
    });

    it('LGT-TC-008: propagates session repository errors', async () => {
      const error = new Error(
        'Database connection failed',
      );

      mockAuthSessionService.revokeSession
        .mockRejectedValue(error);

      const user = createAuthenticatedUser();

      await expect(
        service.logout(user),
      ).rejects.toBe(error);
    });

    it('LGT-TC-009: does not issue a new JWT or create a new session', async () => {
      const user = createAuthenticatedUser();

      await service.logout(user);

      expect(
        mockJwtService.signAsync,
      ).not.toHaveBeenCalled();

      expect(
      mockAuthSessionService.createSession,
    ).not.toHaveBeenCalled();
  });

  it('LGT-TC-010: does not query or modify account credentials', async () => {
    const user = createAuthenticatedUser();

    await service.logout(user);

    expect(
      mockAccountRepository.createQueryBuilder,
    ).not.toHaveBeenCalled();

    expect(
      mockAccountRepository.findOneBy,
    ).not.toHaveBeenCalled();

    expect(
      mockAccountRepository.save,
    ).not.toHaveBeenCalled();

    expect(
      mockPasswordService.hash,
    ).not.toHaveBeenCalled();

    expect(
      mockPasswordService.compare,
    ).not.toHaveBeenCalled();
  });
});

});