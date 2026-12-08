import 'reflect-metadata';

import {
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';

import { DataSource } from 'typeorm';

import { ModerationService } from './moderation.service';

import {
  AdminPostQueryDto,
  PendingPostQueryDto,
  DeletedScope,
} from './dto';

import {
  AccountRole,
  AccountStatus,
  ModerationStatus,
  ModerationSubmissionType,
  RestrictionStatus,
} from '../../common/enums';

describe('ModerationService - Post Lists', () => {
  let service: ModerationService;

  const adminId = '1';

  const accountRepository = {
    findOneBy: jest.fn(),
  };

  const qb = {
    innerJoinAndSelect: jest.fn().mockReturnThis(),
    leftJoinAndMapOne: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn(),
  };

  const postRepository = {
    createQueryBuilder: jest.fn(),
  };

  const dataSource = {
    manager: {
      getRepository: jest.fn(),
    },

    getRepository: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();

    dataSource.manager.getRepository
      .mockReturnValue(accountRepository);

    dataSource.getRepository
      .mockReturnValue(postRepository);

    postRepository.createQueryBuilder
      .mockReturnValue(qb);

    accountRepository.findOneBy
      .mockResolvedValue({
        id: adminId,
        role: AccountRole.ADMIN,
        status: AccountStatus.ACTIVE,
      });

    qb.getManyAndCount
      .mockResolvedValue([[], 0]);

    service = new ModerationService(
      dataSource as unknown as DataSource,
    );
  });

  describe('getAdminPosts', () => {
    it('should return a paginated result', async () => {
      const query = new AdminPostQueryDto();

      const result = await service.getAdminPosts(
        adminId,
        query,
      );

      expect(result).toEqual({
        items: [],
        pagination: {
          page: 1,
          limit: 10,
          total: 0,
          totalPages: 0,
        },
      });
    });

    it('should exclude deleted posts by default', async () => {
      await service.getAdminPosts(
        adminId,
        new AdminPostQueryDto(),
      );

      expect(qb.andWhere).toHaveBeenCalledWith(
        'post.isDeleted = FALSE',
      );
    });

    it('should allow viewing deleted posts', async () => {
      const query = Object.assign(
        new AdminPostQueryDto(),
        {
          deletedScope: DeletedScope.DELETED,
        },
      );

      await service.getAdminPosts(
        adminId,
        query,
      );

      expect(qb.andWhere).toHaveBeenCalledWith(
        'post.isDeleted = TRUE',
      );
    });

    it('should allow viewing all posts', async () => {
      const query = Object.assign(
        new AdminPostQueryDto(),
        {
          deletedScope: DeletedScope.ALL,
        },
      );

      await service.getAdminPosts(
        adminId,
        query,
      );

      expect(qb.andWhere).not.toHaveBeenCalledWith(
        'post.isDeleted = FALSE',
      );

      expect(qb.andWhere).not.toHaveBeenCalledWith(
        'post.isDeleted = TRUE',
      );
    });

    it('should filter by moderation status', async () => {
      const query = Object.assign(
        new AdminPostQueryDto(),
        {
          moderationStatus:
            ModerationStatus.APPROVED,
        },
      );

      await service.getAdminPosts(
        adminId,
        query,
      );

      expect(qb.andWhere).toHaveBeenCalledWith(
        'post.moderationStatus = :moderationStatus',
        {
          moderationStatus:
            ModerationStatus.APPROVED,
        },
      );
    });

    it('should order newest posts first', async () => {
      await service.getAdminPosts(
        adminId,
        new AdminPostQueryDto(),
      );

      expect(qb.orderBy).toHaveBeenCalledWith(
        'post.createdAt',
        'DESC',
      );
    });

    it('should paginate correctly', async () => {
      const query = Object.assign(
        new AdminPostQueryDto(),
        {
          page: 3,
          limit: 20,
        },
      );

      qb.getManyAndCount
        .mockResolvedValue([[], 45]);

      const result =
        await service.getAdminPosts(
          adminId,
          query,
        );

      expect(qb.skip).toHaveBeenCalledWith(40);
      expect(qb.take).toHaveBeenCalledWith(20);

      expect(
        result.pagination.totalPages,
      ).toBe(3);
    });

    it('should reject an invalid date range', async () => {
      const query = Object.assign(
        new AdminPostQueryDto(),
        {
          createdFrom: '2026-12-08',
          createdTo: '2026-12-01',
        },
      );

      await expect(
        service.getAdminPosts(
          adminId,
          query,
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('should filter by rental type, province and ward', async () => {
      const query = Object.assign(
        new AdminPostQueryDto(),
        {
          rentalTypeId: '1',
          provinceId: '2',
          wardId: '3',
        },
      );

      await service.getAdminPosts(
        adminId,
        query,
      );

      expect(qb.andWhere).toHaveBeenCalledWith(
        'post.rentalTypeId = :rentalTypeId',
        { rentalTypeId: '1' },
      );

      expect(qb.andWhere).toHaveBeenCalledWith(
        'province.id = :provinceId',
        { provinceId: '2' },
      );

      expect(qb.andWhere).toHaveBeenCalledWith(
        'post.wardId = :wardId',
        { wardId: '3' },
      );
    });

    it('should reject a non-admin account', async () => {
      accountRepository.findOneBy
        .mockResolvedValueOnce({
          id: adminId,
          role: AccountRole.USER,
          status: AccountStatus.ACTIVE,
        });

      await expect(
        service.getAdminPosts(
          adminId,
          new AdminPostQueryDto(),
        ),
      ).rejects.toBeInstanceOf(
        ForbiddenException,
      );

      expect(
        postRepository.createQueryBuilder,
      ).not.toHaveBeenCalled();
    });
  });

  describe('getPendingPosts', () => {
    it('should only return pending posts', async () => {
      await service.getPendingPosts(
        adminId,
        new PendingPostQueryDto(),
      );

      expect(qb.andWhere).toHaveBeenCalledWith(
        'post.moderationStatus = :pendingStatus',
        {
          pendingStatus:
            ModerationStatus.PENDING,
        },
      );
    });

    it('should exclude deleted posts', async () => {
      await service.getPendingPosts(
        adminId,
        new PendingPostQueryDto(),
      );

      expect(qb.andWhere).toHaveBeenCalledWith(
        'post.isDeleted = FALSE',
      );
    });

    it('should require an open submission', async () => {
      await service.getPendingPosts(
        adminId,
        new PendingPostQueryDto(),
      );

      expect(qb.andWhere).toHaveBeenCalledWith(
        'submission.id IS NOT NULL',
      );
    });

    it('should order oldest submissions first', async () => {
      await service.getPendingPosts(
        adminId,
        new PendingPostQueryDto(),
      );

      expect(qb.orderBy).toHaveBeenCalledWith(
        'submission.submittedAt',
        'ASC',
      );
    });

    it('should filter by submission type', async () => {
      const query = Object.assign(
        new PendingPostQueryDto(),
        {
          submissionType:
            ModerationSubmissionType.NEW,
        },
      );

      await service.getPendingPosts(
        adminId,
        query,
      );

      expect(qb.andWhere).toHaveBeenCalledWith(
        'submission.submissionType = :submissionType',
        {
          submissionType:
            ModerationSubmissionType.NEW,
        },
      );
    });

    it('should allow filtering restricted posts', async () => {
      const query = Object.assign(
        new PendingPostQueryDto(),
        {
          restrictionStatus:
            RestrictionStatus.RESTRICTED,
        },
      );

      await service.getPendingPosts(
        adminId,
        query,
      );

      expect(qb.andWhere).toHaveBeenCalledWith(
        'post.restrictionStatus = :restrictionStatus',
        {
          restrictionStatus:
            RestrictionStatus.RESTRICTED,
        },
      );
    });

    it('should reject a nonexistent admin account', async () => {
      accountRepository.findOneBy
        .mockResolvedValueOnce(null);

      await expect(
        service.getPendingPosts(
          adminId,
          new PendingPostQueryDto(),
        ),
      ).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });
  });
});