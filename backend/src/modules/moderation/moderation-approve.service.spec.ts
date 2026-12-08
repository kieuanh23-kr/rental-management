import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import {
  DataSource,
  EntityManager,
  IsNull,
} from 'typeorm';

import { ModerationService } from './moderation.service';

import {
  Account,
  Post,
  ModerationSubmission,
  ModerationHistory,
  PostRestriction,
} from '../../entities';

import {
  AccountRole,
  AccountStatus,
  ModerationStatus,
  ModerationAction,
  ModerationSubmissionType,
  VisibilityStatus,
  RestrictionStatus,
  RentalStatus,
} from '../../common/enums';

describe('ModerationService - Approve Post', () => {
  let service: ModerationService;

  const adminId = '1';
  const postId = '10';
  const submissionId = '20';

  const dto = {
    contentVersion: '1',
    restrictionVersion: '0',
    submissionId,
    note: 'Bài đăng hợp lệ.',
  };

  const mockAccountRepository = {
    findOneBy: jest.fn(),
  };

  const mockPostRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
  };

  const mockSubmissionRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
  };

  const mockHistoryRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockRestrictionRepository = {
    update: jest.fn(),
  };

  const mockManager = {
    getRepository: jest.fn(
      (entity: unknown) => {
        switch (entity) {
          case Account:
            return mockAccountRepository;

          case Post:
            return mockPostRepository;

          case ModerationSubmission:
            return mockSubmissionRepository;

          case ModerationHistory:
            return mockHistoryRepository;

          case PostRestriction:
            return mockRestrictionRepository;

          default:
            throw new Error(
              'Unexpected repository',
            );
        }
      },
    ),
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

  const createMockPost = () => ({
    id: postId,

    ownerId: '2',

    moderationStatus:
      ModerationStatus.PENDING,

    visibilityStatus:
      VisibilityStatus.PUBLIC,

    restrictionStatus:
      RestrictionStatus.UNRESTRICTED,

    rentalStatus:
      RentalStatus.AVAILABLE,

    isDeleted: false,

    contentVersion: '1',

    restrictionVersion: '0',
  });

  const createMockSubmission = () => ({
    id: submissionId,

    postId,

    submissionType:
      ModerationSubmissionType.NEW,

    submittedContentVersion: '1',

    submittedAt: new Date(),

    reviewedAt: null,
  });

  beforeEach(() => {
    jest.clearAllMocks();

    service = new ModerationService(
      mockDataSource as unknown as DataSource,
    );

    mockAccountRepository.findOneBy
      .mockResolvedValue({
        id: adminId,

        role: AccountRole.ADMIN,

        status: AccountStatus.ACTIVE,
      });

    mockPostRepository.findOne
      .mockResolvedValue(
        createMockPost(),
      );

    mockPostRepository.save
      .mockImplementation(
        async (post) => post,
      );

    mockSubmissionRepository.findOne
      .mockResolvedValue(
        createMockSubmission(),
      );

    mockSubmissionRepository.save
      .mockImplementation(
        async (submission) => submission,
      );

    mockRestrictionRepository.update
      .mockResolvedValue({
        affected: 1,
      });

    mockHistoryRepository.create
      .mockImplementation(
        (history) => history,
      );

    mockHistoryRepository.save
      .mockImplementation(
        async (history) => ({
          ...history,

          id: '100',
        }),
      );
  });

  it('should approve a pending post successfully', async () => {
    const result = await service.approvePost(
      adminId,
      postId,
      dto,
    );

    expect(result.moderationStatus).toBe(
      ModerationStatus.APPROVED,
    );

    expect(result.contentVersion).toBe('1');

    expect(result.restrictionVersion).toBe('0');

    expect(result.historyId).toBe('100');

    expect(result.currentSubmission).toBeNull();

    expect(
      mockPostRepository.findOne,
    ).toHaveBeenCalledWith({
      where: {
        id: postId,
      },

      withDeleted: true,

      lock: {
        mode: 'pessimistic_write',
      },
    });

    expect(
      mockSubmissionRepository.save,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        reviewedAt: expect.any(Date),
      }),
    );

    expect(
      mockHistoryRepository.create,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        postId,

        submissionId,

        actorId: adminId,

        action: ModerationAction.APPROVE,

        previousState:
          expect.objectContaining({
            moderationStatus:
              ModerationStatus.PENDING,
          }),

        newState:
          expect.objectContaining({
            moderationStatus:
              ModerationStatus.APPROVED,
          }),

        reason: null,

        note: dto.note,
      }),
    );

    expect(
      mockRestrictionRepository.update,
    ).not.toHaveBeenCalled();
  });

  it('should allow approval without a note', async () => {
    await service.approvePost(
      adminId,
      postId,
      {
        contentVersion: '1',
        restrictionVersion: '0',
        submissionId,
      },
    );

    expect(
      mockHistoryRepository.create,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        note: null,
      }),
    );
  });

  it('should resolve restrictions when approving a restricted post', async () => {
    mockPostRepository.findOne
      .mockResolvedValue({
        ...createMockPost(),

        restrictionStatus:
          RestrictionStatus.RESTRICTED,

        restrictionVersion: '2',
      });

    mockRestrictionRepository.update
      .mockResolvedValue({
        affected: 3,
      });

    const result = await service.approvePost(
      adminId,
      postId,
      {
        ...dto,

        restrictionVersion: '2',
      },
    );

    expect(result.moderationStatus).toBe(
      ModerationStatus.APPROVED,
    );

    expect(result.restrictionStatus).toBe(
      RestrictionStatus.UNRESTRICTED,
    );

    expect(result.restrictionVersion).toBe('3');

    expect(result.contentVersion).toBe('1');

    expect(
      mockRestrictionRepository.update,
    ).toHaveBeenCalledWith(
      {
        postId,

        resolvedAt: IsNull(),
      },
      {
        resolvedAt: expect.any(Date),
      },
    );
  });

  it('should reject inconsistent restriction data', async () => {
    mockPostRepository.findOne
      .mockResolvedValue({
        ...createMockPost(),

        restrictionStatus:
          RestrictionStatus.RESTRICTED,
      });

    mockRestrictionRepository.update
      .mockResolvedValue({
        affected: 0,
      });

    await expect(
      service.approvePost(
        adminId,
        postId,
        dto,
      ),
    ).rejects.toBeInstanceOf(
      ConflictException,
    );

    expect(
      mockPostRepository.save,
    ).not.toHaveBeenCalled();
  });

  it.each([
    {
      contentVersion: '2',
    },
    {
      restrictionVersion: '1',
    },
  ])(
    'should reject stale version %j',
    async (version) => {
      mockPostRepository.findOne
        .mockResolvedValue({
          ...createMockPost(),

          ...version,
        });

      await expect(
        service.approvePost(
          adminId,
          postId,
          dto,
        ),
      ).rejects.toBeInstanceOf(
        ConflictException,
      );

      expect(
        mockPostRepository.save,
      ).not.toHaveBeenCalled();
    },
  );

  it('should reject a different submission id', async () => {
    mockSubmissionRepository.findOne
      .mockResolvedValue({
        ...createMockSubmission(),

        id: '999',
      });

    await expect(
      service.approvePost(
        adminId,
        postId,
        dto,
      ),
    ).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('should reject a nonexistent post', async () => {
    mockPostRepository.findOne
      .mockResolvedValue(null);

    await expect(
      service.approvePost(
        adminId,
        postId,
        dto,
      ),
    ).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('should reject a deleted post', async () => {
    mockPostRepository.findOne
      .mockResolvedValue({
        ...createMockPost(),

        isDeleted: true,
      });

    await expect(
      service.approvePost(
        adminId,
        postId,
        dto,
      ),
    ).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it.each([
    ModerationStatus.APPROVED,
    ModerationStatus.REJECTED,
  ])(
    'should reject post with status %s',
    async (status) => {
      mockPostRepository.findOne
        .mockResolvedValue({
          ...createMockPost(),

          moderationStatus: status,
        });

      await expect(
        service.approvePost(
          adminId,
          postId,
          dto,
        ),
      ).rejects.toBeInstanceOf(
        ConflictException,
      );
    },
  );

  it('should reject a post without a pending submission', async () => {
    mockSubmissionRepository.findOne
      .mockResolvedValue(null);

    await expect(
      service.approvePost(
        adminId,
        postId,
        dto,
      ),
    ).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('should reject a non-admin account', async () => {
    mockAccountRepository.findOneBy
      .mockResolvedValue({
        id: '2',

        role: AccountRole.USER,

        status: AccountStatus.ACTIVE,
      });

    await expect(
      service.approvePost(
        '2',
        postId,
        dto,
      ),
    ).rejects.toBeInstanceOf(
      ForbiddenException,
    );

    expect(
      mockPostRepository.findOne,
    ).not.toHaveBeenCalled();
  });

  it('should preserve visibility and rental statuses', async () => {
    mockPostRepository.findOne
      .mockResolvedValue({
        ...createMockPost(),

        visibilityStatus:
          VisibilityStatus.HIDDEN,

        rentalStatus:
          RentalStatus.RENTED,
      });

    const result = await service.approvePost(
      adminId,
      postId,
      dto,
    );

    expect(result.visibilityStatus).toBe(
      VisibilityStatus.HIDDEN,
    );

    expect(result.rentalStatus).toBe(
      RentalStatus.RENTED,
    );
  });

  it('should approve updated content with the existing pending submission', async () => {
    mockPostRepository.findOne
      .mockResolvedValue({
        ...createMockPost(),

        contentVersion: '3',
      });

    const result = await service.approvePost(
      adminId,
      postId,
      {
        ...dto,

        contentVersion: '3',
      },
    );

    expect(result.moderationStatus).toBe(
      ModerationStatus.APPROVED,
    );

    expect(result.contentVersion).toBe('3');
  });

  it('should propagate history persistence errors', async () => {
    mockHistoryRepository.save
      .mockRejectedValueOnce(
        new Error('Database error'),
      );

    await expect(
      service.approvePost(
        adminId,
        postId,
        dto,
      ),
    ).rejects.toThrow(
      'Database error',
    );
  });
});