import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { DataSource } from 'typeorm';

import {
  Account,
  Post,
} from '../../entities';

import {
  AccountRole,
  AccountStatus,
  ModerationStatus,
  VisibilityStatus,
  RestrictionStatus,
  RentalStatus,
} from '../../common/enums';

import {
  FileStorageService,
} from '../image/services/file-storage.service';

import { PostService } from './post.service';

describe('PostService - Status', () => {
  let service: PostService;
  let currentPost: Post;

  const accountRepository = {
    findOneBy: jest.fn(),
  };

  const postRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
    remove: jest.fn(),
  };

  const manager = {
    getRepository: jest.fn(),
  };

  const dataSource = {
    transaction: jest.fn(),
  };

  const fileStorageService = {
    removeImage: jest.fn(),
  };

  const ownerId = '1';
  const postId = '100';

  beforeEach(() => {
    jest.resetAllMocks();

    currentPost = {
      id: postId,
      ownerId,

      moderationStatus:
        ModerationStatus.PENDING,

      visibilityStatus:
        VisibilityStatus.PUBLIC,

      restrictionStatus:
        RestrictionStatus.UNRESTRICTED,

      rentalStatus:
        RentalStatus.AVAILABLE,

      isDeleted: false,
      deletedAt: null,

      contentVersion: '2',
      restrictionVersion: '1',

      createdAt: new Date(),
      updatedAt: new Date(),
    } as Post;

    manager.getRepository
      .mockImplementation(
        (entity: unknown) => {
          if (entity === Account) {
            return accountRepository;
          }

          if (entity === Post) {
            return postRepository;
          }

          throw new Error(
            'Unexpected repository',
          );
        },
      );

    dataSource.transaction
      .mockImplementation(
        async (callback) =>
          callback(manager),
      );

    accountRepository.findOneBy
      .mockResolvedValue({
        id: ownerId,
        role: AccountRole.USER,
        status: AccountStatus.ACTIVE,
      });

    postRepository.findOne
      .mockResolvedValue(currentPost);

    postRepository.save
      .mockImplementation(
        async (post) => post,
      );

    service = new PostService(
      dataSource as unknown as DataSource,

      fileStorageService as unknown as
        FileStorageService,
    );
  });

  // ==================================================
  // 1. Update visibility
  // ==================================================

  describe('updateVisibility', () => {
    it('should hide a public post', async () => {
      const result =
        await service.updateVisibility(
          ownerId,
          postId,
          VisibilityStatus.HIDDEN,
        );

      expect(result.visibilityStatus).toBe(
        VisibilityStatus.HIDDEN,
      );

      expect(
        postRepository.save,
      ).toHaveBeenCalledTimes(1);
    });

    it('should show a hidden post', async () => {
      currentPost.visibilityStatus =
        VisibilityStatus.HIDDEN;

      const result =
        await service.updateVisibility(
          ownerId,
          postId,
          VisibilityStatus.PUBLIC,
        );

      expect(result.visibilityStatus).toBe(
        VisibilityStatus.PUBLIC,
      );
    });

    it('should reject hiding an already hidden post', async () => {
      currentPost.visibilityStatus =
        VisibilityStatus.HIDDEN;

      await expect(
        service.updateVisibility(
          ownerId,
          postId,
          VisibilityStatus.HIDDEN,
        ),
      ).rejects.toBeInstanceOf(
        ConflictException,
      );

      expect(
        postRepository.save,
      ).not.toHaveBeenCalled();
    });

    it('should reject showing an already public post', async () => {
      await expect(
        service.updateVisibility(
          ownerId,
          postId,
          VisibilityStatus.PUBLIC,
        ),
      ).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('should reject an invalid visibility status', async () => {
      await expect(
        service.updateVisibility(
          ownerId,
          postId,
          'INVALID' as VisibilityStatus,
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it.each([
      ModerationStatus.PENDING,
      ModerationStatus.APPROVED,
      ModerationStatus.REJECTED,
    ])(
      'should allow hiding a %s post',
      async (moderationStatus) => {
        currentPost.moderationStatus =
          moderationStatus;

        const result =
          await service.updateVisibility(
            ownerId,
            postId,
            VisibilityStatus.HIDDEN,
          );

        expect(
          result.moderationStatus,
        ).toBe(moderationStatus);

        expect(
          result.visibilityStatus,
        ).toBe(
          VisibilityStatus.HIDDEN,
        );
      },
    );

    it('should preserve independent statuses and versions', async () => {
      currentPost.restrictionStatus =
        RestrictionStatus.RESTRICTED;

      currentPost.rentalStatus =
        RentalStatus.RENTED;

      const result =
        await service.updateVisibility(
          ownerId,
          postId,
          VisibilityStatus.HIDDEN,
        );

      expect(result.restrictionStatus).toBe(
        RestrictionStatus.RESTRICTED,
      );

      expect(result.rentalStatus).toBe(
        RentalStatus.RENTED,
      );

      expect(result.contentVersion).toBe('2');
      expect(result.restrictionVersion).toBe('1');
    });
  });

  // ==================================================
  // 2. Update rental status
  // ==================================================

  describe('updateRentalStatus', () => {
    it('should mark a post as rented', async () => {
      const result =
        await service.updateRentalStatus(
          ownerId,
          postId,
          RentalStatus.RENTED,
        );

      expect(result.rentalStatus).toBe(
        RentalStatus.RENTED,
      );
    });

    it('should mark a rented post as available', async () => {
      currentPost.rentalStatus =
        RentalStatus.RENTED;

      const result =
        await service.updateRentalStatus(
          ownerId,
          postId,
          RentalStatus.AVAILABLE,
        );

      expect(result.rentalStatus).toBe(
        RentalStatus.AVAILABLE,
      );
    });

    it('should reject an unchanged rental status', async () => {
      await expect(
        service.updateRentalStatus(
          ownerId,
          postId,
          RentalStatus.AVAILABLE,
        ),
      ).rejects.toBeInstanceOf(
        ConflictException,
      );

      expect(
        postRepository.save,
      ).not.toHaveBeenCalled();
    });

    it('should reject an invalid rental status', async () => {
      await expect(
        service.updateRentalStatus(
          ownerId,
          postId,
          'INVALID' as RentalStatus,
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('should preserve other statuses and versions', async () => {
      currentPost.visibilityStatus =
        VisibilityStatus.HIDDEN;

      currentPost.moderationStatus =
        ModerationStatus.APPROVED;

      currentPost.restrictionStatus =
        RestrictionStatus.RESTRICTED;

      const result =
        await service.updateRentalStatus(
          ownerId,
          postId,
          RentalStatus.RENTED,
        );

      expect(result.visibilityStatus).toBe(
        VisibilityStatus.HIDDEN,
      );

      expect(result.moderationStatus).toBe(
        ModerationStatus.APPROVED,
      );

      expect(result.restrictionStatus).toBe(
        RestrictionStatus.RESTRICTED,
      );

      expect(result.contentVersion).toBe('2');
      expect(result.restrictionVersion).toBe('1');
    });
  });

  // ==================================================
  // 3. Soft delete
  // ==================================================

  describe('deletePost', () => {
    it('should soft delete a post', async () => {
      const result =
        await service.deletePost(
          ownerId,
          postId,
        );

      expect(result.isDeleted).toBe(true);

      expect(result.deletedAt)
        .toBeInstanceOf(Date);

      expect(
        postRepository.save,
      ).toHaveBeenCalledTimes(1);
    });

    it('should not physically delete the post', async () => {
      await service.deletePost(
        ownerId,
        postId,
      );

      expect(
        postRepository.delete,
      ).not.toHaveBeenCalled();

      expect(
        postRepository.remove,
      ).not.toHaveBeenCalled();
    });

    it('should preserve post images', async () => {
      await service.deletePost(
        ownerId,
        postId,
      );

      expect(
        fileStorageService.removeImage,
      ).not.toHaveBeenCalled();
    });

    it('should preserve previous statuses and versions', async () => {
      const result =
        await service.deletePost(
          ownerId,
          postId,
        );

      expect(result.moderationStatus).toBe(
        ModerationStatus.PENDING,
      );

      expect(result.visibilityStatus).toBe(
        VisibilityStatus.PUBLIC,
      );

      expect(result.restrictionStatus).toBe(
        RestrictionStatus.UNRESTRICTED,
      );

      expect(result.rentalStatus).toBe(
        RentalStatus.AVAILABLE,
      );

      expect(result.contentVersion).toBe('2');
      expect(result.restrictionVersion).toBe('1');
    });

    it.each([
      ModerationStatus.PENDING,
      ModerationStatus.APPROVED,
      ModerationStatus.REJECTED,
    ])(
      'should allow deleting a %s post',
      async (moderationStatus) => {
        currentPost.moderationStatus =
          moderationStatus;

        const result =
          await service.deletePost(
            ownerId,
            postId,
          );

        expect(result.isDeleted).toBe(true);

        expect(result.moderationStatus).toBe(
          moderationStatus,
        );
      },
    );
  });

  // ==================================================
  // 4. Ownership and authorization
  // ==================================================

  describe('authorization', () => {
    it('should reject a locked account', async () => {
      accountRepository.findOneBy
        .mockResolvedValue({
          id: ownerId,
          role: AccountRole.USER,
          status: AccountStatus.LOCKED,
        });

      await expect(
        service.updateVisibility(
          ownerId,
          postId,
          VisibilityStatus.HIDDEN,
        ),
      ).rejects.toBeInstanceOf(
        ForbiddenException,
      );

      expect(
        postRepository.findOne,
      ).not.toHaveBeenCalled();
    });

    it('should reject visibility changes for unavailable posts', async () => {
      postRepository.findOne
        .mockResolvedValue(null);

      await expect(
        service.updateVisibility(
          ownerId,
          postId,
          VisibilityStatus.HIDDEN,
        ),
      ).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('should reject rental changes for unavailable posts', async () => {
      postRepository.findOne
        .mockResolvedValue(null);

      await expect(
        service.updateRentalStatus(
          ownerId,
          postId,
          RentalStatus.RENTED,
        ),
      ).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('should reject deleting unavailable posts', async () => {
      postRepository.findOne
        .mockResolvedValue(null);

      await expect(
        service.deletePost(
          ownerId,
          postId,
        ),
      ).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('should verify ownership and lock the post', async () => {
      await service.updateVisibility(
        ownerId,
        postId,
        VisibilityStatus.HIDDEN,
      );

      expect(
        postRepository.findOne,
      ).toHaveBeenCalledWith({
        where: {
          id: postId,
          ownerId,
          isDeleted: false,
        },

        lock: {
          mode: 'pessimistic_write',
        },
      });
    });
  });
});