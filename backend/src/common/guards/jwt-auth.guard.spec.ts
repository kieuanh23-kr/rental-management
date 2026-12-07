import {
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';

import { Account } from '../../entities/account.entity';

import {
  AccountRole,
  AccountStatus,
} from '../enums';

import {
  AuthenticatedRequest,
} from '../interfaces/authenticated-user.interface';

import {
  AuthSessionService,
} from '../../modules/auth/services/auth-session.service';

import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;

  const mockJwtSecret = 'a'.repeat(64);

  const mockJwtService = {
    verifyAsync: jest.fn(),
  };

  const mockConfigService = {
    getOrThrow: jest.fn(),
  };

  const mockAuthSessionService = {
    findActiveSession: jest.fn(),
  };

  const mockAccountRepository = {
    findOne: jest.fn(),
  };

  const createPayload = (
    overrides: Record<string, unknown> = {},
  ) => {
    const now = Math.floor(Date.now() / 1000);

    return {
      sub: '2',
      sid: '101',
      role: AccountRole.USER,
      iat: now,
      exp: now + 86400,
      ...overrides,
    };
  };

  const createContext = (
    authorization: string | undefined =
      'Bearer mock-access-token',
  ) => {
    const request = {
      headers: {
        authorization,
      },
    } as AuthenticatedRequest;

    const context = {
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue(
          request,
        ),
      }),
    } as unknown as ExecutionContext;

    return {
      context,
      request,
    };
  };

  const createGuard = () =>
    new JwtAuthGuard(
      mockJwtService as unknown as JwtService,

      mockConfigService as unknown as ConfigService,

      mockAuthSessionService as unknown as AuthSessionService,

      mockAccountRepository as unknown as Repository<Account>,
    );

  beforeEach(() => {
    jest.resetAllMocks();

    mockConfigService.getOrThrow
      .mockReturnValue(mockJwtSecret);

    mockJwtService.verifyAsync
      .mockResolvedValue(createPayload());

    mockAuthSessionService.findActiveSession
      .mockResolvedValue({
        id: '101',
        accountId: '2',
        expiresAt: new Date(
          Date.now() + 86400000,
        ),
        revokedAt: null,
      });

    mockAccountRepository.findOne
      .mockResolvedValue({
        id: '2',
        role: AccountRole.USER,
        status: AccountStatus.ACTIVE,
      });

    guard = createGuard();
  });

  it('JWT-TC-001: initializes the guard', () => {
    expect(guard).toBeDefined();

    expect(mockConfigService.getOrThrow)
      .toHaveBeenCalledWith(
        'auth.jwtSecret',
      );
  });

  it('JWT-TC-002: authenticates a valid User', async () => {
    const { context, request } =
      createContext();

    await expect(
      guard.canActivate(context),
    ).resolves.toBe(true);

    expect(request.user).toEqual({
      accountId: '2',
      sessionId: '101',
      role: AccountRole.USER,
    });
  });

  it('JWT-TC-003: authenticates a valid Admin', async () => {
    mockJwtService.verifyAsync
      .mockResolvedValue(
        createPayload({
          sub: '1',
          role: AccountRole.ADMIN,
        }),
      );

    mockAuthSessionService.findActiveSession
      .mockResolvedValue({
        id: '101',
        accountId: '1',
        revokedAt: null,
      });

    mockAccountRepository.findOne
      .mockResolvedValue({
        id: '1',
        role: AccountRole.ADMIN,
        status: AccountStatus.ACTIVE,
      });

    const { context, request } =
      createContext();

    await expect(
      guard.canActivate(context),
    ).resolves.toBe(true);

    expect(request.user).toEqual({
      accountId: '1',
      sessionId: '101',
      role: AccountRole.ADMIN,
    });
  });

  it('JWT-TC-004: rejects missing Authorization Header', async () => {
    const { context, request } =
      createContext();

    delete request.headers.authorization;

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );

    expect(mockJwtService.verifyAsync)
      .not.toHaveBeenCalled();
  });

  it('JWT-TC-005: rejects invalid authentication scheme', async () => {
    const { context } =
      createContext('Basic mock-token');

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('JWT-TC-006: rejects missing access token', async () => {
    const { context } =
      createContext('Bearer');

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('JWT-TC-007: rejects malformed Authorization Header', async () => {
    const { context } =
      createContext('Bearer token extra');

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('JWT-TC-008: accepts lowercase bearer scheme', async () => {
    const { context } =
      createContext('bearer mock-access-token');

    await expect(
      guard.canActivate(context),
    ).resolves.toBe(true);
  });

  it('JWT-TC-009: rejects invalid JWT signature', async () => {
    mockJwtService.verifyAsync
      .mockRejectedValue(
        new Error('invalid signature'),
      );

    const { context } = createContext();

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );

    expect(
      mockAuthSessionService.findActiveSession,
    ).not.toHaveBeenCalled();
  });

  it('JWT-TC-010: rejects expired JWT', async () => {
    mockJwtService.verifyAsync
      .mockRejectedValue(
        new Error('jwt expired'),
      );

    const { context } = createContext();

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('JWT-TC-011: verifies JWT with configured secret and algorithm', async () => {
    const { context } = createContext();

    await guard.canActivate(context);

    expect(mockJwtService.verifyAsync)
      .toHaveBeenCalledWith(
        'mock-access-token',
        {
          secret: mockJwtSecret,
          algorithms: ['HS256'],
          ignoreExpiration: false,
        },
      );
  });

  it('JWT-TC-012: rejects invalid payload', async () => {
    mockJwtService.verifyAsync
      .mockResolvedValue(null);

    const { context } = createContext();

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it.each([
    ['JWT-TC-013', 'sub', 'invalid-id'],
    ['JWT-TC-014', 'sid', '0'],
    [
      'JWT-TC-015',
      'sub',
      '9223372036854775808',
    ],
    ['JWT-TC-016', 'role', 'GUEST'],
    ['JWT-TC-017', 'iat', undefined],
    ['JWT-TC-018', 'exp', undefined],
  ])(
    '%s: rejects invalid payload field %s',
    async (_testId, field, value) => {
      mockJwtService.verifyAsync
        .mockResolvedValue(
          createPayload({
            [field as string]: value,
          }),
        );

      const { context } = createContext();

      await expect(
        guard.canActivate(context),
      ).rejects.toBeInstanceOf(
        UnauthorizedException,
      );

      expect(
        mockAuthSessionService.findActiveSession,
      ).not.toHaveBeenCalled();
    },
  );

  it('JWT-TC-019: rejects future issued-at time', async () => {
    const now = Math.floor(Date.now() / 1000);

    mockJwtService.verifyAsync
      .mockResolvedValue(
        createPayload({
          iat: now + 3600,
        }),
      );

    const { context } = createContext();

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('JWT-TC-020: rejects invalid expiration time', async () => {
    const now = Math.floor(Date.now() / 1000);

    mockJwtService.verifyAsync
      .mockResolvedValue(
        createPayload({
          iat: now - 100,
          exp: now - 1,
        }),
      );

    const { context } = createContext();

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('JWT-TC-021: rejects inactive session', async () => {
    mockAuthSessionService.findActiveSession
      .mockResolvedValue(null);

    const { context } = createContext();

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );

    expect(mockAccountRepository.findOne)
      .not.toHaveBeenCalled();
  });

  it('JWT-TC-022: validates session ID and account ID', async () => {
    const { context } = createContext();

    await guard.canActivate(context);

    expect(
      mockAuthSessionService.findActiveSession,
    ).toHaveBeenCalledWith(
      '101',
      '2',
    );
  });

  it('JWT-TC-023: rejects missing account', async () => {
    mockAccountRepository.findOne
      .mockResolvedValue(null);

    const { context } = createContext();

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('JWT-TC-024: rejects locked account', async () => {
    mockAccountRepository.findOne
      .mockResolvedValue({
        id: '2',
        role: AccountRole.USER,
        status: AccountStatus.LOCKED,
      });

    const { context } = createContext();

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('JWT-TC-025: rejects inconsistent account role', async () => {
    mockAccountRepository.findOne
      .mockResolvedValue({
        id: '2',
        role: AccountRole.ADMIN,
        status: AccountStatus.ACTIVE,
      });

    const { context } = createContext();

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('JWT-TC-026: selects only required account fields', async () => {
    const { context } = createContext();

    await guard.canActivate(context);

    expect(mockAccountRepository.findOne)
      .toHaveBeenCalledWith({
        where: {
          id: '2',
        },
        select: {
          id: true,
          role: true,
          status: true,
        },
      });
  });

  it('JWT-TC-027: excludes sensitive authentication data', async () => {
    const { context, request } =
      createContext();

    await guard.canActivate(context);

    expect(Object.keys(request.user!).sort())
      .toEqual([
        'accountId',
        'role',
        'sessionId',
      ]);

    expect(request.user)
      .not.toHaveProperty('passwordHash');

    expect(request.user)
      .not.toHaveProperty('accessToken');

    expect(request.user)
      .not.toHaveProperty('jwtSecret');
  });

  it('JWT-TC-028: propagates session lookup errors', async () => {
    const error = new Error(
      'Session database unavailable',
    );

    mockAuthSessionService.findActiveSession
      .mockRejectedValue(error);

    const { context } = createContext();

    await expect(
      guard.canActivate(context),
    ).rejects.toBe(error);

    expect(mockAccountRepository.findOne)
      .not.toHaveBeenCalled();
  });

  it('JWT-TC-029: propagates account lookup errors', async () => {
    const error = new Error(
      'Account database unavailable',
    );

    mockAccountRepository.findOne
      .mockRejectedValue(error);

    const { context } = createContext();

    await expect(
      guard.canActivate(context),
    ).rejects.toBe(error);
  });

  it('JWT-TC-030: fails when JWT secret is missing', () => {
    mockConfigService.getOrThrow
      .mockImplementation(() => {
        throw new Error(
          'Missing JWT secret',
        );
      });

    expect(() => createGuard())
      .toThrow('Missing JWT secret');
  });
});