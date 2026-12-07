import { BadRequestException } from '@nestjs/common';

import { Test, TestingModule } from '@nestjs/testing';

import { getRepositoryToken } from '@nestjs/typeorm';

import { IsNull, MoreThan } from 'typeorm';

import { AuthSession } from '../../../entities';

import { AccountStatus } from '../../../common/enums';

import { AuthSessionService } from './auth-session.service';

describe('AuthSessionService', () => {
  let service: AuthSessionService;
  let moduleRef: TestingModule;

  const accountId = '5';
  const sessionId = '101';

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
  };

  const createMockSession = (): AuthSession => ({
    id: sessionId,
    accountId,
    expiresAt: new Date(Date.now() + 3600000),
    revokedAt: null,
    createdAt: new Date(),
  } as AuthSession);

  beforeEach(async () => {
    jest.resetAllMocks();

    moduleRef = await Test.createTestingModule({
      providers: [
        AuthSessionService,
        {
          provide: getRepositoryToken(AuthSession),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = moduleRef.get<AuthSessionService>(
      AuthSessionService,
    );
  });

  afterEach(async () => {
    jest.useRealTimers();
    await moduleRef.close();
  });

  it('SES-TC-001: initializes AuthSessionService', () => {
    expect(service).toBeDefined();
  });

  describe('createSession', () => {
    it('SES-TC-002: creates a valid session', async () => {
      const session = createMockSession();

      mockRepository.create.mockReturnValue(
        session,
      );

      mockRepository.save.mockResolvedValue(
        session,
      );

      const result = await service.createSession(
        accountId,
        session.expiresAt,
      );

      expect(mockRepository.create)
        .toHaveBeenCalledWith({
          accountId,
          expiresAt: session.expiresAt,
          revokedAt: null,
        });

      expect(mockRepository.save)
        .toHaveBeenCalledWith(session);

      expect(result).toEqual(session);
    });

    it('SES-TC-003: rejects an expired session date', async () => {
      const expiresAt = new Date(
        Date.now() - 1000,
      );

      await expect(
        service.createSession(
          accountId,
          expiresAt,
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );

      expect(mockRepository.create)
        .not.toHaveBeenCalled();

      expect(mockRepository.save)
        .not.toHaveBeenCalled();
    });

    it('SES-TC-004: rejects an expiration equal to current time', async () => {
      const expiresAt = new Date();

      await expect(
        service.createSession(
          accountId,
          expiresAt,
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('SES-TC-005: rejects an invalid Date', async () => {
      await expect(
        service.createSession(
          accountId,
          new Date('invalid'),
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('SES-TC-006: rejects a non-Date expiration', async () => {
      await expect(
        service.createSession(
          accountId,
          'invalid' as unknown as Date,
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('findActiveSession', () => {
    it('SES-TC-007: returns an active session', async () => {
      const session = createMockSession();

      mockRepository.findOne.mockResolvedValue(
        session,
      );

      const result =
        await service.findActiveSession(
          sessionId,
          accountId,
        );

      expect(result).toEqual(session);
    });

    it('SES-TC-008: returns null when no active session exists', async () => {
      mockRepository.findOne.mockResolvedValue(
        null,
      );

      await expect(
        service.findActiveSession(
          sessionId,
          accountId,
        ),
      ).resolves.toBeNull();
    });

    it('SES-TC-009: applies all active session conditions', async () => {
      const now = new Date(
        '2026-12-04T03:00:00.000Z',
      );

      jest.useFakeTimers().setSystemTime(now);

      mockRepository.findOne.mockResolvedValue(
        null,
      );

      await service.findActiveSession(
        sessionId,
        accountId,
      );

      expect(mockRepository.findOne)
        .toHaveBeenCalledWith({
          where: {
            id: sessionId,
            accountId,
            revokedAt: IsNull(),
            expiresAt: MoreThan(now),
            account: {
              status: AccountStatus.ACTIVE,
            },
          },
          relations: {
            account: true,
          },
        });
    });
  });

  describe('revokeSession', () => {
    it('SES-TC-010: revokes a session successfully', async () => {
      mockRepository.update.mockResolvedValue({
        affected: 1,
      });

      await expect(
        service.revokeSession(
          sessionId,
          accountId,
        ),
      ).resolves.toBe(true);
    });

    it('SES-TC-011: returns false when no session is updated', async () => {
      mockRepository.update.mockResolvedValue({
        affected: 0,
      });

      await expect(
        service.revokeSession(
          sessionId,
          accountId,
        ),
      ).resolves.toBe(false);
    });

    it('SES-TC-012: revokes only the matching non-revoked session', async () => {
      const now = new Date(
        '2026-12-04T03:00:00.000Z',
      );

      jest.useFakeTimers().setSystemTime(now);

      mockRepository.update.mockResolvedValue({
        affected: 1,
      });

      await service.revokeSession(
        sessionId,
        accountId,
      );

      expect(mockRepository.update)
        .toHaveBeenCalledWith(
          {
            id: sessionId,
            accountId,
            revokedAt: IsNull(),
          },
          {
            revokedAt: now,
          },
        );
    });
  });

  describe('revokeAllSessions', () => {
    it('SES-TC-013: returns the number of revoked sessions', async () => {
      mockRepository.update.mockResolvedValue({
        affected: 3,
      });

      await expect(
        service.revokeAllSessions(accountId),
      ).resolves.toBe(3);
    });

    it('SES-TC-014: returns zero when no sessions are updated', async () => {
      mockRepository.update.mockResolvedValue({
        affected: 0,
      });

      await expect(
        service.revokeAllSessions(accountId),
      ).resolves.toBe(0);
    });

    it('SES-TC-015: revokes only non-revoked sessions of the account', async () => {
      const now = new Date(
        '2026-12-04T03:00:00.000Z',
      );

      jest.useFakeTimers().setSystemTime(now);

      mockRepository.update.mockResolvedValue({
        affected: 2,
      });

      await service.revokeAllSessions(
        accountId,
      );

      expect(mockRepository.update)
        .toHaveBeenCalledWith(
          {
            accountId,
            revokedAt: IsNull(),
          },
          {
            revokedAt: now,
          },
        );
    });
  });

  describe('database errors', () => {
    it('SES-TC-016: propagates errors when creating a session', async () => {
      const session = createMockSession();

      const error = new Error(
        'Database unavailable',
      );

      mockRepository.create.mockReturnValue(
        session,
      );

      mockRepository.save.mockRejectedValue(
        error,
      );

      await expect(
        service.createSession(
          accountId,
          session.expiresAt,
        ),
      ).rejects.toThrow(
        'Database unavailable',
      );
    });

    it('SES-TC-017: propagates errors when finding a session', async () => {
      mockRepository.findOne.mockRejectedValue(
        new Error('Database unavailable'),
      );

      await expect(
        service.findActiveSession(
          sessionId,
          accountId,
        ),
      ).rejects.toThrow(
        'Database unavailable',
      );
    });

    it('SES-TC-018: propagates errors when revoking a session', async () => {
      mockRepository.update.mockRejectedValue(
        new Error('Database unavailable'),
      );

      await expect(
        service.revokeSession(
          sessionId,
          accountId,
        ),
      ).rejects.toThrow(
        'Database unavailable',
      );
    });

    it('SES-TC-019: propagates errors when revoking all sessions', async () => {
      mockRepository.update.mockRejectedValue(
        new Error('Database unavailable'),
      );

      await expect(
        service.revokeAllSessions(accountId),
      ).rejects.toThrow(
        'Database unavailable',
      );
    });
  });

  describe('Defensive ID Validation', () => {
    const invalidIds: unknown[] = [
      undefined,
      null,
      '',
      '0',
      '-1',
      '001',
      '1.5',
      'abc',
      '9223372036854775808',
      101,
    ];

    it.each(invalidIds)(
      'AUTH-SES-DEF-001: rejects invalid account ID in createSession: %p',
      async (invalidId) => {
        const expiresAt = new Date(
          Date.now() + 60000,
        );

        await expect(
          service.createSession(
            invalidId as string,
            expiresAt,
          ),
        ).rejects.toBeInstanceOf(
          BadRequestException,
        );

        expect(
          mockRepository.create,
        ).not.toHaveBeenCalled();

        expect(
          mockRepository.save,
        ).not.toHaveBeenCalled();
      },
    );

    it.each(invalidIds)(
      'AUTH-SES-DEF-002: rejects invalid session ID in findActiveSession: %p',
      async (invalidId) => {
        await expect(
          service.findActiveSession(
            invalidId as string,
            '2',
          ),
        ).rejects.toBeInstanceOf(
          BadRequestException,
        );

        expect(
          mockRepository.findOne,
        ).not.toHaveBeenCalled();
      },
    );

    it.each(invalidIds)(
      'AUTH-SES-DEF-003: rejects invalid account ID in findActiveSession: %p',
      async (invalidId) => {
        await expect(
          service.findActiveSession(
            '101',
            invalidId as string,
          ),
        ).rejects.toBeInstanceOf(
          BadRequestException,
        );

        expect(
          mockRepository.findOne,
        ).not.toHaveBeenCalled();
      },
    );

    it.each(invalidIds)(
      'AUTH-SES-DEF-004: rejects invalid session ID in revokeSession: %p',
      async (invalidId) => {
        await expect(
          service.revokeSession(
            invalidId as string,
            '2',
          ),
        ).rejects.toBeInstanceOf(
          BadRequestException,
        );

        expect(
          mockRepository.update,
        ).not.toHaveBeenCalled();
      },
    );

    it.each(invalidIds)(
      'AUTH-SES-DEF-005: rejects invalid account ID in revokeSession: %p',
      async (invalidId) => {
        await expect(
          service.revokeSession(
            '101',
            invalidId as string,
          ),
        ).rejects.toBeInstanceOf(
          BadRequestException,
        );

        expect(
          mockRepository.update,
        ).not.toHaveBeenCalled();
      },
    );

    it.each(invalidIds)(
      'AUTH-SES-DEF-006: rejects invalid account ID in revokeAllSessions: %p',
      async (invalidId) => {
        await expect(
          service.revokeAllSessions(
            invalidId as string,
          ),
        ).rejects.toBeInstanceOf(
          BadRequestException,
        );

        expect(
          mockRepository.update,
        ).not.toHaveBeenCalled();
      },
    );

    it('AUTH-SES-DEF-007: accepts maximum valid PostgreSQL bigint ID', async () => {
      mockRepository.update
        .mockResolvedValue({
          affected: 1,
        });

      await expect(
        service.revokeSession(
          '9223372036854775807',
          '2',
        ),
      ).resolves.toBe(true);
    });
  });


});
