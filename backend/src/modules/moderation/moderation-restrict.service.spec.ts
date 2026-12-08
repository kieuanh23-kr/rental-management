import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import {
  DataSource,
  EntityManager,
} from 'typeorm';

import {
  Account,
  Post,
  PostRestriction,
  ModerationHistory,
  ModerationSubmission,
} from '../../entities';

import {
  AccountRole,
  AccountStatus,
  ModerationStatus,
  VisibilityStatus,
  RestrictionStatus,
  RentalStatus,
  ModerationAction,
  RestrictionSource,
} from '../../common/enums';

import { RestrictPostDto } from './dto';
import { ModerationService } from './moderation.service';

describe('ModerationService - restrictPost', () => {
  let service: ModerationService;

  const adminId = '10';
  const postId = '100';

  const mockAccountRepository = {
    findOneBy: jest.fn(),
  };

  const mockPostRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
  };

  const mockHistoryRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockRestrictionRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockManager = {
    getRepository: jest.fn(),
  };

  const mockDataSource = {
    transaction: jest.fn(
      async (
        callback: (
          manager: EntityManager,
        ) => Promise<unknown>,
      ) =>
        callback(
          mockManager as unknown as EntityManager,
        ),
    ),
  };

  const createDto = (
    overrides: Partial<RestrictPostDto> = {},
  ): RestrictPostDto => ({
    contentVersion: '3',
    restrictionVersion: '0',
    reason: 'Thong tin bai dang chua chinh xac.',
    ...overrides,
  });

  const createPost = (
    overrides: Partial<Post> = {},
  ): Post =>
    ({
      id: postId,
      ownerId: '20',
      moderationStatus: ModerationStatus.APPROVED,
      visibilityStatus: VisibilityStatus.PUBLIC,
      restrictionStatus:
        RestrictionStatus.UNRESTRICTED,
      rentalStatus: RentalStatus.AVAILABLE,
      isDeleted: false,
      contentVersion: '3',
      restrictionVersion: '0',
      ...overrides,
    }) as Post;

  beforeEach(() => {
    jest.resetAllMocks();

    mockDataSource.transaction.mockImplementation(
      async (callback) =>
        callback(
          mockManager as unknown as EntityManager,
        ),
    );

    mockManager.getRepository.mockImplementation(
      (entity) => {
        if (entity === Account) {
          return mockAccountRepository;
        }

        if (entity === Post) {
          return mockPostRepository;
        }

        if (entity === ModerationHistory) {
          return mockHistoryRepository;
        }

        if (entity === PostRestriction) {
          return mockRestrictionRepository;
        }

        throw new Error('Unexpected repository');
      },
    );

    mockAccountRepository.findOneBy
      .mockResolvedValue({
        id: adminId,
        role: AccountRole.ADMIN,
        status: AccountStatus.ACTIVE,
      });

    mockPostRepository.findOne
      .mockResolvedValue(createPost());

    mockPostRepository.save
      .mockImplementation(async (post) => post);

    mockHistoryRepository.create
      .mockImplementation((history) => history);

    mockHistoryRepository.save
      .mockImplementation(async (history) => ({
        ...history,
        id: '500',
      }));

    mockRestrictionRepository.create
      .mockImplementation(
        (restriction) => restriction,
      );

    mockRestrictionRepository.save
      .mockImplementation(async (restriction) => ({
        ...restriction,
        id: '600',
      }));

    service = new ModerationService(
      mockDataSource as unknown as DataSource,
    );
  });

  it('should restrict an approved post successfully', async () => {
    const result = await service.restrictPost(
      adminId,
      postId,
      createDto(),
    );

    expect(result).toEqual(
      expect.objectContaining({
        id: postId,
        moderationStatus:
          ModerationStatus.APPROVED,
        restrictionStatus:
          RestrictionStatus.RESTRICTED,
        contentVersion: '3',
        restrictionVersion: '1',
        historyId: '500',
        restrictionId: '600',
        submissionId: null,
        currentSubmission: null,
        restrictedAt: expect.any(Date),
      }),
    );
  });

  it('should lock the post for modification', async () => {
    await service.restrictPost(
      adminId,
      postId,
      createDto(),
    );

    expect(
      mockPostRepository.findOne,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: postId },
        withDeleted: true,
        lock: {
          mode: 'pessimistic_write',
        },
      }),
    );
  });

  it('should preserve unrelated post states', async () => {
    mockPostRepository.findOne.mockResolvedValue(
      createPost({
        visibilityStatus: VisibilityStatus.HIDDEN,
        rentalStatus: RentalStatus.RENTED,
      }),
    );

    const result = await service.restrictPost(
      adminId,
      postId,
      createDto(),
    );

    expect(result).toEqual(
      expect.objectContaining({
        moderationStatus:
          ModerationStatus.APPROVED,
        visibilityStatus: VisibilityStatus.HIDDEN,
        rentalStatus: RentalStatus.RENTED,
        isDeleted: false,
        contentVersion: '3',
      }),
    );
  });

  it('should increment restriction version correctly', async () => {
    mockPostRepository.findOne.mockResolvedValue(
      createPost({
        restrictionVersion: '5',
      }),
    );

    const result = await service.restrictPost(
      adminId,
      postId,
      createDto({
        restrictionVersion: '5',
      }),
    );

    expect(result.restrictionVersion).toBe('6');
    expect(result.contentVersion).toBe('3');
  });

  it('should create RESTRICT moderation history', async () => {
    await service.restrictPost(
      adminId,
      postId,
      createDto(),
    );

    expect(
      mockHistoryRepository.create,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        postId,
        actorId: adminId,
        submissionId: null,
        action: ModerationAction.RESTRICT,
        previousState: expect.objectContaining({
          restrictionStatus:
            RestrictionStatus.UNRESTRICTED,
        }),
        newState: expect.objectContaining({
          restrictionStatus:
            RestrictionStatus.RESTRICTED,
        }),
        reason: createDto().reason,
        note: null,
        createdAt: expect.any(Date),
      }),
    );
  });

  it('should create an active direct restriction', async () => {
    await service.restrictPost(
      adminId,
      postId,
      createDto(),
    );

    expect(
      mockRestrictionRepository.create,
    ).toHaveBeenCalledWith({
      postId,
      historyId: '500',
      source: RestrictionSource.DIRECT,
      reportId: null,
      reason: createDto().reason,
      createdAt: expect.any(Date),
      resolvedAt: null,
    });
  });

  it('should trim restriction reason', async () => {
    await service.restrictPost(
      adminId,
      postId,
      createDto({
        reason: '  Invalid listing information  ',
      }),
    );

    expect(
      mockRestrictionRepository.create,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        reason: 'Invalid listing information',
      }),
    );
  });

  it.each(['', '   ', 'a'.repeat(1001)])(
    'should reject an invalid restriction reason',
    async (reason) => {
      await expect(
        service.restrictPost(
          adminId,
          postId,
          createDto({ reason }),
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );

      expect(
        mockPostRepository.save,
      ).not.toHaveBeenCalled();
    },
  );

  it('should reject a nonexistent administrator', async () => {
    mockAccountRepository.findOneBy
      .mockResolvedValue(null);

    await expect(
      service.restrictPost(
        adminId,
        postId,
        createDto(),
      ),
    ).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('should reject a normal user', async () => {
    mockAccountRepository.findOneBy
      .mockResolvedValue({
        id: adminId,
        role: AccountRole.USER,
        status: AccountStatus.ACTIVE,
      });

    await expect(
      service.restrictPost(
        adminId,
        postId,
        createDto(),
      ),
    ).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('should reject a locked administrator', async () => {
    mockAccountRepository.findOneBy
      .mockResolvedValue({
        id: adminId,
        role: AccountRole.ADMIN,
        status: AccountStatus.LOCKED,
      });

    await expect(
      service.restrictPost(
        adminId,
        postId,
        createDto(),
      ),
    ).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('should reject a nonexistent post', async () => {
    mockPostRepository.findOne
      .mockResolvedValue(null);

    await expect(
      service.restrictPost(
        adminId,
        postId,
        createDto(),
      ),
    ).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('should reject a deleted post', async () => {
    mockPostRepository.findOne.mockResolvedValue(
      createPost({
        isDeleted: true,
      }),
    );

    await expect(
      service.restrictPost(
        adminId,
        postId,
        createDto(),
      ),
    ).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it.each([
    ModerationStatus.PENDING,
    ModerationStatus.REJECTED,
  ])(
    'should reject a post with status %s',
    async (moderationStatus) => {
      mockPostRepository.findOne.mockResolvedValue(
        createPost({
          moderationStatus,
        }),
      );

      await expect(
        service.restrictPost(
          adminId,
          postId,
          createDto(),
        ),
      ).rejects.toBeInstanceOf(
        ConflictException,
      );
    },
  );

  it('should reject an already restricted post', async () => {
    mockPostRepository.findOne.mockResolvedValue(
      createPost({
        restrictionStatus:
          RestrictionStatus.RESTRICTED,
      }),
    );

    await expect(
      service.restrictPost(
        adminId,
        postId,
        createDto(),
      ),
    ).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('should reject stale content version', async () => {
    await expect(
      service.restrictPost(
        adminId,
        postId,
        createDto({
          contentVersion: '2',
        }),
      ),
    ).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('should reject stale restriction version', async () => {
    await expect(
      service.restrictPost(
        adminId,
        postId,
        createDto({
          restrictionVersion: '2',
        }),
      ),
    ).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('should not create or update submissions', async () => {
    await service.restrictPost(
      adminId,
      postId,
      createDto(),
    );

    expect(
      mockManager.getRepository,
    ).not.toHaveBeenCalledWith(
      ModerationSubmission,
    );
  });

  it('should execute all writes in one transaction', async () => {
    await service.restrictPost(
      adminId,
      postId,
      createDto(),
    );

    expect(
      mockDataSource.transaction,
    ).toHaveBeenCalledTimes(1);

    expect(
      mockPostRepository.save,
    ).toHaveBeenCalledTimes(1);

    expect(
      mockHistoryRepository.save,
    ).toHaveBeenCalledTimes(1);

    expect(
      mockRestrictionRepository.save,
    ).toHaveBeenCalledTimes(1);

    expect(
      mockPostRepository.save.mock
        .invocationCallOrder[0],
    ).toBeLessThan(
      mockHistoryRepository.save.mock
        .invocationCallOrder[0],
    );

    expect(
      mockHistoryRepository.save.mock
        .invocationCallOrder[0],
    ).toBeLessThan(
      mockRestrictionRepository.save.mock
        .invocationCallOrder[0],
    );
  });

  it('should propagate database errors', async () => {
    mockRestrictionRepository.save
      .mockRejectedValue(
        new Error('Database error'),
      );

    await expect(
      service.restrictPost(
        adminId,
        postId,
        createDto(),
      ),
    ).rejects.toThrow('Database error');
  });
});