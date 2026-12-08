import {
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import {
  DataSource,
  EntityManager,
} from 'typeorm';

import { ModerationService } from './moderation.service';

import {
  Account,
  Post,
  PostImage,
  PostAmenity,
  ModerationSubmission,
  ModerationHistory,
  PostRestriction,
} from '../../entities';

import {
  AccountRole,
  AccountStatus,
  ModerationStatus,
  VisibilityStatus,
  RestrictionStatus,
  RentalStatus,
  ModerationSubmissionType,
  ModerationAction,
} from '../../common/enums';

describe('ModerationService - Post Detail', () => {
  let service: ModerationService;

  const adminId = '1';
  const postId = '10';

  const now = new Date();

  const mockAccountRepository = {
    findOneBy: jest.fn(),
  };

  const mockQueryBuilder = {
    innerJoinAndSelect: jest.fn(),
    leftJoinAndMapOne: jest.fn(),
    andWhere: jest.fn(),
    getOne: jest.fn(),
  };

  const mockPostRepository = {
    createQueryBuilder: jest.fn(),
  };

  const mockImageRepository = {
    find: jest.fn(),
  };

  const mockPostAmenityRepository = {
    find: jest.fn(),
  };

  const mockSubmissionRepository = {
    findOne: jest.fn(),
  };

  const mockHistoryRepository = {
    findOne: jest.fn(),
  };

  const mockRestrictionRepository = {
    find: jest.fn(),
  };

  const mockManager = {
    getRepository: jest.fn(
      (entity: unknown) => {
        switch (entity) {
          case Account:
            return mockAccountRepository;

          case Post:
            return mockPostRepository;

          case PostImage:
            return mockImageRepository;

          case PostAmenity:
            return mockPostAmenityRepository;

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
        _isolationLevel: string,
        callback: (
          manager: EntityManager,
        ) => Promise<unknown>,
      ) => callback(
        mockManager as unknown as EntityManager,
      ),
    ),
  };

  const createMockSubmission = () => ({
    id: '20',
    postId,
    submissionType:
      ModerationSubmissionType.NEW,
    submittedContentVersion: '1',
    submittedAt: now,
    reviewedAt: null,
  });

  const createMockPost = () => ({
    id: postId,

    ownerId: '2',
    rentalTypeId: '3',
    wardId: '4',

    title: 'Cho thuê phòng trọ đầy đủ tiện nghi',
    description: 'Nội dung mô tả bài đăng mẫu.',
    addressDetail: '123 Đường số 1',

    area: '25.50',
    rentPrice: '2500000',
    deposit: '2500000',
    electricityPrice: '3500',
    waterPrice: '20000',
    otherCosts: null,

    contactName: 'Nguyen Van Test',
    contactPhone: '0912345678',
    zaloPhone: null,

    moderationStatus:
      ModerationStatus.PENDING,

    visibilityStatus:
      VisibilityStatus.PUBLIC,

    restrictionStatus:
      RestrictionStatus.UNRESTRICTED,

    rentalStatus:
      RentalStatus.AVAILABLE,

    contentVersion: '1',
    restrictionVersion: '0',

    isDeleted: false,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,

    owner: {
      id: '2',
      fullName: 'Nguyen Van Test',
      email: 'test@example.com',
      phone: '0912345678',
      status: AccountStatus.ACTIVE,
      passwordHash: 'private-password-hash',
    },

    rentalType: {
      id: '3',
      name: 'Phòng trọ',
    },

    ward: {
      id: '4',
      name: 'Phường A',

      province: {
        id: '5',
        name: 'Hà Nội',
      },
    },

    coverImage: {
      id: '30',
      isCover: true,
    },

    currentSubmission:
      createMockSubmission(),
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

    mockPostRepository.createQueryBuilder
      .mockReturnValue(mockQueryBuilder);

    mockQueryBuilder.innerJoinAndSelect
      .mockReturnValue(mockQueryBuilder);

    mockQueryBuilder.leftJoinAndMapOne
      .mockReturnValue(mockQueryBuilder);

    mockQueryBuilder.andWhere
      .mockReturnValue(mockQueryBuilder);

    mockQueryBuilder.getOne
      .mockResolvedValue(createMockPost());

    mockImageRepository.find
      .mockResolvedValue([
        {
          id: '30',
          postId,
          filePath: 'uploads/test.jpg',
          isCover: true,
          displayOrder: 1,
        },
      ]);

    mockPostAmenityRepository.find
      .mockResolvedValue([
        {
          postId,
          amenityId: '6',

          amenity: {
            id: '6',
            name: 'Wi-Fi',
          },
        },
      ]);

    mockSubmissionRepository.findOne
      .mockResolvedValue(
        createMockSubmission(),
      );

    mockHistoryRepository.findOne
      .mockResolvedValue(null);

    mockRestrictionRepository.find
      .mockResolvedValue([]);
  });

  it('should return post detail successfully', async () => {
    const result = await service.getAdminPostDetail(
      adminId,
      postId,
    );

    expect(result.id).toBe(postId);

    expect(result.title).toBe(
      'Cho thuê phòng trọ đầy đủ tiện nghi',
    );

    expect(result.contentVersion).toBe('1');

    expect(result.restrictionVersion).toBe('0');

    expect(result.currentSubmission).toEqual(
      expect.objectContaining({
        id: '20',
        submissionType:
          ModerationSubmissionType.NEW,
      }),
    );
  });

  it('should use a consistent read transaction', async () => {
    await service.getAdminPostDetail(
      adminId,
      postId,
    );

    expect(
      mockDataSource.transaction,
    ).toHaveBeenCalledWith(
      'REPEATABLE READ',
      expect.any(Function),
    );
  });

  it('should return images and amenities', async () => {
    const result = await service.getAdminPostDetail(
      adminId,
      postId,
    );

    expect(result.images).toEqual([
      {
        id: '30',
        imageUrl: '/api/images/30',
        isCover: true,
        displayOrder: 1,
      },
    ]);

    expect(result.amenities).toEqual([
      {
        id: '6',
        name: 'Wi-Fi',
      },
    ]);
  });

  it('should not expose sensitive information', async () => {
    const result = await service.getAdminPostDetail(
      adminId,
      postId,
    );

    expect(result.owner).not.toHaveProperty(
      'passwordHash',
    );

    expect(result.images[0]).not.toHaveProperty(
      'filePath',
    );
  });

  it('should allow approving and rejecting a pending post', async () => {
    const result = await service.getAdminPostDetail(
      adminId,
      postId,
    );

    expect(result.allowedActions).toEqual({
      canApprove: true,
      canReject: true,
      canRestrict: false,
    });
  });

  it('should disable review when current submission does not exist', async () => {
    mockQueryBuilder.getOne.mockResolvedValue({
      ...createMockPost(),
      currentSubmission: null,
    });

    const result = await service.getAdminPostDetail(
      adminId,
      postId,
    );

    expect(result.allowedActions).toEqual({
      canApprove: false,
      canReject: false,
      canRestrict: false,
    });
  });

  it('should allow restriction of an approved unrestricted post', async () => {
    mockQueryBuilder.getOne.mockResolvedValue({
      ...createMockPost(),

      moderationStatus:
        ModerationStatus.APPROVED,

      currentSubmission: null,
    });

    const result = await service.getAdminPostDetail(
      adminId,
      postId,
    );

    expect(result.allowedActions).toEqual({
      canApprove: false,
      canReject: false,
      canRestrict: true,
    });
  });

  it('should disable all actions for a deleted post', async () => {
    mockQueryBuilder.getOne.mockResolvedValue({
      ...createMockPost(),

      isDeleted: true,
      deletedAt: now,
    });

    const result = await service.getAdminPostDetail(
      adminId,
      postId,
    );

    expect(result.isDeleted).toBe(true);

    expect(result.deletedAt).toEqual(now);

    expect(result.allowedActions).toEqual({
      canApprove: false,
      canReject: false,
      canRestrict: false,
    });
  });

  it('should allow viewing posts of locked owners', async () => {
    const post = createMockPost();

    post.owner.status = AccountStatus.LOCKED;

    mockQueryBuilder.getOne
      .mockResolvedValue(post);

    const result = await service.getAdminPostDetail(
      adminId,
      postId,
    );

    expect(result.owner.status).toBe(
      AccountStatus.LOCKED,
    );

    expect(result.allowedActions.canApprove)
      .toBe(true);
  });

  it('should return latest moderation result', async () => {
    mockHistoryRepository.findOne
      .mockResolvedValue({
        id: '40',
        submissionId: '20',
        actorId: adminId,

        action: ModerationAction.REJECT,

        actor: {
          id: adminId,
          username: 'admin',
          fullName: null,
        },

        previousState: {
          moderationStatus:
            ModerationStatus.PENDING,
        },

        newState: {
          moderationStatus:
            ModerationStatus.REJECTED,
        },

        reason: 'Nội dung không hợp lệ.',
        note: null,
        createdAt: now,
      });

    const result = await service.getAdminPostDetail(
      adminId,
      postId,
    );

    expect(result.latestModerationResult)
      .toEqual(
        expect.objectContaining({
          id: '40',
          action: ModerationAction.REJECT,
          reason: 'Nội dung không hợp lệ.',
        }),
      );
  });

  it('should distinguish active and resolved restrictions', async () => {
    mockRestrictionRepository.find
      .mockResolvedValue([
        {
          id: '50',
          historyId: '40',
          source: 'DIRECT',
          reportId: null,
          reason: 'Nội dung sai sự thật.',
          createdAt: now,
          resolvedAt: null,
        },
        {
          id: '51',
          historyId: '41',
          source: 'DIRECT',
          reportId: null,
          reason: 'Thông tin không rõ ràng.',
          createdAt: now,
          resolvedAt: now,
        },
      ]);

    const result = await service.getAdminPostDetail(
      adminId,
      postId,
    );

    expect(result.restrictions).toHaveLength(2);

    expect(result.activeRestrictions)
      .toHaveLength(1);

    expect(result.activeRestrictions[0].id)
      .toBe('50');
  });

  it('should reject a nonexistent post', async () => {
    mockQueryBuilder.getOne
      .mockResolvedValue(null);

    await expect(
      service.getAdminPostDetail(
        adminId,
        postId,
      ),
    ).rejects.toBeInstanceOf(
      NotFoundException,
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
      service.getAdminPostDetail(
        '2',
        postId,
      ),
    ).rejects.toBeInstanceOf(
      ForbiddenException,
    );

    expect(
      mockPostRepository.createQueryBuilder,
    ).not.toHaveBeenCalled();
  });
});