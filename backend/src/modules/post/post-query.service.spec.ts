import { NotFoundException } from '@nestjs/common';
import { DataSource, ILike } from 'typeorm';

import {
  Post,
  PostImage,
  PostAmenity,
  PostRestriction,
  ModerationSubmission,
  ModerationHistory,
} from '../../entities';

import {
  ModerationStatus,
  VisibilityStatus,
  RestrictionStatus,
  RentalStatus,
  ModerationAction,
  ModerationSubmissionType,
} from '../../common/enums';

import {
  FileStorageService,
} from '../image/services/file-storage.service';

import {
  PostQueryDto,
  PostHistoryQueryDto,
} from './dto';

import { PostService } from './post.service';

describe('PostService - Query', () => {
  let service: PostService;

  const mockPostRepository = {
    findAndCount: jest.fn(),
    findOne: jest.fn(),
  };

  const mockImageRepository = {
    findBy: jest.fn(),
    find: jest.fn(),
  };

  const mockAmenityRepository = {
    find: jest.fn(),
  };

  const mockSubmissionRepository = {
    findOne: jest.fn(),
  };

  const mockHistoryRepository = {
    findOne: jest.fn(),
    findAndCount: jest.fn(),
  };

  const mockRestrictionRepository = {
    find: jest.fn(),
  };

  const repositories = new Map<unknown, unknown>([
    [Post, mockPostRepository],
    [PostImage, mockImageRepository],
    [PostAmenity, mockAmenityRepository],
    [ModerationSubmission, mockSubmissionRepository],
    [ModerationHistory, mockHistoryRepository],
    [PostRestriction, mockRestrictionRepository],
  ]);

  const mockDataSource = {
    getRepository: jest.fn(),
  };

  const ownerId = '1';

  const post = {
    id: '100',
    ownerId: '1',
    title: 'Cho thue phong tro',
    description: 'Phong tro sach se va day du tien nghi.',
    rentalTypeId: '1',
    wardId: '10',

    rentalType: {
      id: '1',
      name: 'Phong tro',
    },

    ward: {
      id: '10',
      name: 'Phuong Test',
      provinceId: '1',

      province: {
        id: '1',
        name: 'Ha Noi',
      },
    },

    addressDetail: '123 Duong so 1',
    area: '25.50',
    rentPrice: '2500000',

    deposit: null,
    electricityPrice: null,
    waterPrice: null,
    otherCosts: null,

    contactName: null,
    contactPhone: '0900000001',
    zaloPhone: null,

    moderationStatus: ModerationStatus.PENDING,
    visibilityStatus: VisibilityStatus.PUBLIC,
    restrictionStatus: RestrictionStatus.UNRESTRICTED,
    rentalStatus: RentalStatus.AVAILABLE,

    isDeleted: false,
    contentVersion: '1',
    restrictionVersion: '0',

    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const image = {
    id: '200',
    postId: '100',
    filePath: 'test-image.jpg',
    isCover: true,
    displayOrder: 1,
  };

  const submission = {
    id: '300',
    postId: '100',
    submissionType: ModerationSubmissionType.NEW,
    submittedContentVersion: '1',
    submittedAt: new Date(),
    reviewedAt: null,
  };

  const history = {
    id: '400',
    postId: '100',
    submissionId: '300',
    actorId: '1',

    action: ModerationAction.SUBMIT,

    previousState: null,

    newState: {
      moderationStatus: ModerationStatus.PENDING,
      visibilityStatus: VisibilityStatus.PUBLIC,
      restrictionStatus: RestrictionStatus.UNRESTRICTED,
      rentalStatus: RentalStatus.AVAILABLE,
      isDeleted: false,
    },

    reason: null,
    note: null,
    createdAt: new Date(),
  };

  beforeEach(() => {
    jest.resetAllMocks();

    mockDataSource.getRepository
      .mockImplementation(
        (entity: unknown) =>
          repositories.get(entity),
      );

    mockPostRepository.findAndCount
      .mockResolvedValue([[post], 1]);

    mockPostRepository.findOne
      .mockResolvedValue(post);

    mockImageRepository.findBy
      .mockResolvedValue([image]);

    mockImageRepository.find
      .mockResolvedValue([image]);

    mockAmenityRepository.find
      .mockResolvedValue([
        {
          postId: '100',
          amenityId: '1',
          amenity: {
            id: '1',
            name: 'Wifi',
          },
        },
      ]);

    mockSubmissionRepository.findOne
      .mockResolvedValue(submission);

    mockHistoryRepository.findOne
      .mockResolvedValue(null);

    mockHistoryRepository.findAndCount
      .mockResolvedValue([[history], 1]);

    mockRestrictionRepository.find
      .mockResolvedValue([]);

    service = new PostService(
      mockDataSource as unknown as DataSource,
      {} as FileStorageService,
    );
  });

  describe('getMyPosts', () => {
    it('should return personal posts', async () => {
      const result = await service.getMyPosts(
        ownerId,
        new PostQueryDto(),
      );

      expect(result.items).toHaveLength(1);

      expect(result.items[0].id).toBe('100');

      expect(result.pagination).toEqual({
        page: 1,
        limit: 10,
        total: 1,
        totalPages: 1,
      });
    });

    it('should only query owned and non-deleted posts', async () => {
      await service.getMyPosts(
        ownerId,
        new PostQueryDto(),
      );

      expect(
        mockPostRepository.findAndCount,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            ownerId,
            isDeleted: false,
          },
        }),
      );
    });

    it('should return the cover image', async () => {
      const result = await service.getMyPosts(
        ownerId,
        new PostQueryDto(),
      );

      expect(
        result.items[0].coverImage,
      ).toEqual({
        id: '200',
        imageUrl: '/api/images/200',
        isCover: true,
        displayOrder: 1,
      });
    });

    it('should search posts by title', async () => {
      const query = new PostQueryDto();
      query.keyword = 'phong';

      await service.getMyPosts(
        ownerId,
        query,
      );

      expect(
        mockPostRepository.findAndCount,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            ownerId,
            isDeleted: false,
            title: ILike('%phong%'),
          },
        }),
      );
    });

    it('should combine all filters', async () => {
      const query = new PostQueryDto();

      query.rentalTypeId = '1';
      query.moderationStatus =
        ModerationStatus.PENDING;
      query.visibilityStatus =
        VisibilityStatus.PUBLIC;
      query.restrictionStatus =
        RestrictionStatus.UNRESTRICTED;
      query.rentalStatus =
        RentalStatus.AVAILABLE;

      await service.getMyPosts(
        ownerId,
        query,
      );

      expect(
        mockPostRepository.findAndCount,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            ownerId,
            isDeleted: false,

            rentalTypeId: '1',
            moderationStatus:
              ModerationStatus.PENDING,
            visibilityStatus:
              VisibilityStatus.PUBLIC,
            restrictionStatus:
              RestrictionStatus.UNRESTRICTED,
            rentalStatus:
              RentalStatus.AVAILABLE,
          },
        }),
      );
    });

    it('should paginate posts correctly', async () => {
      const query = new PostQueryDto();

      query.page = 2;
      query.limit = 5;

      mockPostRepository.findAndCount
        .mockResolvedValue([
          [post],
          11,
        ]);

      const result = await service.getMyPosts(
        ownerId,
        query,
      );

      expect(
        mockPostRepository.findAndCount,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 5,
          take: 5,
          order: {
            createdAt: 'DESC',
            id: 'DESC',
          },
        }),
      );

      expect(
        result.pagination.totalPages,
      ).toBe(3);
    });

    it('should return an empty list when no posts exist', async () => {
      mockPostRepository.findAndCount
        .mockResolvedValue([[], 0]);

      const result = await service.getMyPosts(
        ownerId,
        new PostQueryDto(),
      );

      expect(result.items).toEqual([]);
      expect(result.pagination.total).toBe(0);

      expect(
        mockImageRepository.findBy,
      ).not.toHaveBeenCalled();
    });

    it('should return null when cover image is missing', async () => {
      mockImageRepository.findBy
        .mockResolvedValue([]);

      const result = await service.getMyPosts(
        ownerId,
        new PostQueryDto(),
      );

      expect(
        result.items[0].coverImage,
      ).toBeNull();
    });
  });

  describe('getMyPostDetail', () => {
    it('should return post detail', async () => {
      const result =
        await service.getMyPostDetail(
          ownerId,
          '100',
        );

      expect(result.id).toBe('100');
      expect(result.ownerId).toBe(ownerId);

      expect(result.images).toHaveLength(1);
      expect(result.amenityIds).toEqual(['1']);

      expect(
        result.moderationSubmission
          ?.submissionType,
      ).toBe(ModerationSubmissionType.NEW);

      expect(result.provinceName).toBe('Ha Noi');

      expect(
        result.activeRestrictions,
      ).toEqual([]);
    });

    it('should verify ownership and soft-delete status', async () => {
      await service.getMyPostDetail(
        ownerId,
        '100',
      );

      expect(
        mockPostRepository.findOne,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: '100',
            ownerId,
            isDeleted: false,
          },
        }),
      );
    });

    it('should reject unavailable posts', async () => {
      mockPostRepository.findOne
        .mockResolvedValue(null);

      await expect(
        service.getMyPostDetail(
          ownerId,
          '999',
        ),
      ).rejects.toBeInstanceOf(
        NotFoundException,
      );

      expect(
        mockImageRepository.find,
      ).not.toHaveBeenCalled();
    });

    it('should return null when no review exists', async () => {
      const result =
        await service.getMyPostDetail(
          ownerId,
          '100',
        );

      expect(result.latestReview).toBeNull();
    });

    it('should return the latest rejection reason', async () => {
      mockHistoryRepository.findOne
        .mockResolvedValue({
          ...history,

          action: ModerationAction.REJECT,
          reason: 'Noi dung khong phu hop.',
        });

      const result =
        await service.getMyPostDetail(
          ownerId,
          '100',
        );

      expect(
        result.latestReview?.action,
      ).toBe(ModerationAction.REJECT);

      expect(
        result.latestReview?.reason,
      ).toBe('Noi dung khong phu hop.');
    });

    it('should separate active and resolved restrictions', async () => {
      mockRestrictionRepository.find
        .mockResolvedValue([
          {
            id: '1',
            source: 'DIRECT',
            reason: 'Active reason',
            createdAt: new Date(),
            resolvedAt: null,
          },
          {
            id: '2',
            source: 'DIRECT',
            reason: 'Resolved reason',
            createdAt: new Date(),
            resolvedAt: new Date(),
          },
        ]);

      const result =
        await service.getMyPostDetail(
          ownerId,
          '100',
        );

      expect(
        result.activeRestrictions,
      ).toHaveLength(1);

      expect(
        result.resolvedRestrictions,
      ).toHaveLength(1);

      expect(
        result.activeRestrictions[0].id,
      ).toBe('1');

      expect(
        result.resolvedRestrictions[0].id,
      ).toBe('2');
    });

    it('should not expose internal image paths', async () => {
      const result =
        await service.getMyPostDetail(
          ownerId,
          '100',
        );

      expect(
        result.images[0],
      ).not.toHaveProperty('filePath');
    });
  });

  describe('getMyPostModerationHistory', () => {
    it('should return paginated moderation history', async () => {
      const result =
        await service.getMyPostModerationHistory(
          ownerId,
          '100',
          new PostHistoryQueryDto(),
        );

      expect(result.items).toHaveLength(1);

      expect(result.items[0].action).toBe(
        ModerationAction.SUBMIT,
      );

      expect(result.pagination.total).toBe(1);
    });

    it('should sort histories from newest to oldest', async () => {
      await service.getMyPostModerationHistory(
        ownerId,
        '100',
        new PostHistoryQueryDto(),
      );

      expect(
        mockHistoryRepository.findAndCount,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            postId: '100',
          },
          order: {
            createdAt: 'DESC',
            id: 'DESC',
          },
        }),
      );
    });

    it('should reject history access for unavailable posts', async () => {
      mockPostRepository.findOne
        .mockResolvedValue(null);

      await expect(
        service.getMyPostModerationHistory(
          ownerId,
          '999',
          new PostHistoryQueryDto(),
        ),
      ).rejects.toBeInstanceOf(
        NotFoundException,
      );

      expect(
        mockHistoryRepository.findAndCount,
      ).not.toHaveBeenCalled();
    });

    it('should not expose internal actor identity', async () => {
      const result =
        await service.getMyPostModerationHistory(
          ownerId,
          '100',
          new PostHistoryQueryDto(),
        );

      expect(
        result.items[0],
      ).not.toHaveProperty('actorId');
    });
  });
});