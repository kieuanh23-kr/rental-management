import 'reflect-metadata';

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { DataSource } from 'typeorm';

import { PostService } from './post.service';

import { FileStorageService } from
  '../image/services/file-storage.service';

import {
  Account,
  Post,
  Ward,
  PostAmenity,
  PostImage,
  ModerationSubmission,
  ModerationHistory,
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

describe('PostService - resubmitPost', () => {
  let service: PostService;
  let post: Post;

  const ownerId = '1';
  const postId = '10';

  const accountRepository = {
    findOneBy: jest.fn(),
  };

  const postRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
  };

  const wardRepository = {
    findOneBy: jest.fn(),
  };

  const amenityRepository = {
    findBy: jest.fn(),
  };

  const imageRepository = {
    find: jest.fn(),
  };

  const submissionRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const historyRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockFileStorageService = {
    validateImageCount: jest.fn(),
    validateImage: jest.fn(),
    readImage: jest.fn(),
  };

  const manager = {
    getRepository: jest.fn(),
  };

  const dataSource = {
    transaction: jest.fn(),
  };

  beforeEach(() => {
    jest.resetAllMocks();

    post = {
      id: postId,
      ownerId,
      rentalTypeId: '1',
      wardId: '1',

      title: 'Cho thuê phòng trọ đầy đủ tiện nghi',

      description:
        'Phòng trọ sạch sẽ, thoáng mát và có đầy đủ tiện nghi cơ bản.',

      addressDetail: '123 Đường số 1',

      area: '25.50',
      rentPrice: '2500000',
      deposit: '2500000',

      electricityPrice: '3500',
      waterPrice: '20000',
      otherCosts: null,

      contactName: 'Nguyễn Văn A',
      contactPhone: '0912345678',
      zaloPhone: null,

      moderationStatus:
        ModerationStatus.REJECTED,

      visibilityStatus:
        VisibilityStatus.HIDDEN,

      restrictionStatus:
        RestrictionStatus.UNRESTRICTED,

      rentalStatus:
        RentalStatus.RENTED,

      isDeleted: false,

      contentVersion: '3',
      restrictionVersion: '1',

      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
    } as Post;

    dataSource.transaction.mockImplementation(
      async (callback) => callback(manager),
    );

    manager.getRepository.mockImplementation(
      (entity) => {
        if (entity === Account) {
          return accountRepository;
        }

        if (entity === Post) {
          return postRepository;
        }

        if (entity === Ward) {
          return wardRepository;
        }

        if (entity === PostAmenity) {
          return amenityRepository;
        }

        if (entity === PostImage) {
          return imageRepository;
        }

        if (entity === ModerationSubmission) {
          return submissionRepository;
        }

        if (entity === ModerationHistory) {
          return historyRepository;
        }

        throw new Error(
          'Unexpected repository',
        );
      },
    );

    accountRepository.findOneBy.mockResolvedValue({
      id: ownerId,
      role: AccountRole.USER,
      status: AccountStatus.ACTIVE,
    });

    postRepository.findOne.mockResolvedValue(
      post,
    );

    postRepository.save.mockImplementation(
      async (value) => value,
    );

    wardRepository.findOneBy.mockResolvedValue({
      id: '1',
      provinceId: '1',
    });

    amenityRepository.findBy.mockResolvedValue(
      [],
    );

    imageRepository.find.mockResolvedValue([
      {
        id: '1',
        postId,
        filePath: 'test.jpg',
        isCover: true,
        displayOrder: 1,
      },
    ]);

    submissionRepository.create.mockImplementation(
      (value) => value,
    );

    submissionRepository.save.mockImplementation(
      async (value) => ({
        ...value,
        id: '100',
      }),
    );

    historyRepository.create.mockImplementation(
      (value) => value,
    );

    historyRepository.save.mockImplementation(
      async (value) => ({
        ...value,
        id: '200',
      }),
    );

    mockFileStorageService.readImage.mockResolvedValue({
      buffer: Buffer.from([0xff, 0xd8, 0xff]),
      contentType: 'image/jpeg',
    });

    mockFileStorageService
      .validateImageCount
      .mockImplementation(
        (count: number) => {
          if (count < 1 || count > 10) {
            throw new BadRequestException();
          }
        },
      );

    service = new PostService(
    dataSource as unknown as DataSource,
    mockFileStorageService as unknown as FileStorageService,
    );

    // Hàm này đã được kiểm thử tại bước 9.9.
    jest
      .spyOn(
        service as any,
        'validateCatalogReferences',
      )
      .mockResolvedValue(undefined);
  });

  describe('successful resubmission', () => {
    it('should resubmit a rejected post', async () => {
      const result =
        await service.resubmitPost(
          ownerId,
          postId,
        );

      expect(result.moderationStatus).toBe(
        ModerationStatus.PENDING,
      );

      expect(result.submissionType).toBe(
        ModerationSubmissionType.REJECTED_REVIEW,
      );

      expect(
        result.moderationResubmitted,
      ).toBe(true);
    });

    it('should resubmit an approved restricted post', async () => {
      post.moderationStatus =
        ModerationStatus.APPROVED;

      post.restrictionStatus =
        RestrictionStatus.RESTRICTED;

      const result =
        await service.resubmitPost(
          ownerId,
          postId,
        );

      expect(result.moderationStatus).toBe(
        ModerationStatus.PENDING,
      );

      expect(result.submissionType).toBe(
        ModerationSubmissionType.RESTRICTED_REVIEW,
      );
    });

    it('should prioritize restricted review', async () => {
      post.restrictionStatus =
        RestrictionStatus.RESTRICTED;

      const result =
        await service.resubmitPost(
          ownerId,
          postId,
        );

      expect(result.submissionType).toBe(
        ModerationSubmissionType.RESTRICTED_REVIEW,
      );
    });

    it('should preserve independent statuses', async () => {
      post.restrictionStatus =
        RestrictionStatus.RESTRICTED;

      const result =
        await service.resubmitPost(
          ownerId,
          postId,
        );

      expect(result.visibilityStatus).toBe(
        VisibilityStatus.HIDDEN,
      );

      expect(result.rentalStatus).toBe(
        RentalStatus.RENTED,
      );

      expect(result.restrictionStatus).toBe(
        RestrictionStatus.RESTRICTED,
      );

      expect(result.isDeleted).toBe(false);
    });

    it('should preserve content and restriction versions', async () => {
      const result =
        await service.resubmitPost(
          ownerId,
          postId,
        );

      expect(result.contentVersion).toBe('3');

      expect(
        result.restrictionVersion,
      ).toBe('1');
    });

    it('should create a new moderation submission', async () => {
      await service.resubmitPost(
        ownerId,
        postId,
      );

      expect(
        submissionRepository.save,
      ).toHaveBeenCalledTimes(1);

      expect(
        submissionRepository.save,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          postId,
          submissionType:
            ModerationSubmissionType.REJECTED_REVIEW,
          submittedContentVersion: '3',
          reviewedAt: null,
        }),
      );
    });

    it('should create a RESUBMIT history', async () => {
      await service.resubmitPost(
        ownerId,
        postId,
      );

      expect(
        historyRepository.save,
      ).toHaveBeenCalledTimes(1);

      expect(
        historyRepository.save,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          postId,
          actorId: ownerId,
          submissionId: '100',

          action: ModerationAction.RESUBMIT,

          previousState:
            expect.objectContaining({
              moderationStatus:
                ModerationStatus.REJECTED,
            }),

          newState:
            expect.objectContaining({
              moderationStatus:
                ModerationStatus.PENDING,
            }),
        }),
      );
    });

    it('should lock the post for update', async () => {
      await service.resubmitPost(
        ownerId,
        postId,
      );

      expect(
        postRepository.findOne,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: postId,
            ownerId,
            isDeleted: false,
          },

          lock: {
            mode: 'pessimistic_write',
          },
        }),
      );
    });
  });

  describe('invalid resubmission', () => {
    it('should reject a pending post', async () => {
      post.moderationStatus =
        ModerationStatus.PENDING;

      await expect(
        service.resubmitPost(
          ownerId,
          postId,
        ),
      ).rejects.toBeInstanceOf(
        ConflictException,
      );

      expect(
        submissionRepository.save,
      ).not.toHaveBeenCalled();
    });

    it('should reject an approved unrestricted post', async () => {
      post.moderationStatus =
        ModerationStatus.APPROVED;

      await expect(
        service.resubmitPost(
          ownerId,
          postId,
        ),
      ).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('should reject an inaccessible post', async () => {
      postRepository.findOne.mockResolvedValue(
        null,
      );

      await expect(
        service.resubmitPost(
          ownerId,
          postId,
        ),
      ).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('should reject a locked account', async () => {
      accountRepository.findOneBy.mockResolvedValue({
        id: ownerId,
        role: AccountRole.USER,
        status: AccountStatus.LOCKED,
      });

      await expect(
        service.resubmitPost(
          ownerId,
          postId,
        ),
      ).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });

    it('should reject invalid post content', async () => {
      post.title = 'Ngắn';

      await expect(
        service.resubmitPost(
          ownerId,
          postId,
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );

      expect(
        postRepository.save,
      ).not.toHaveBeenCalled();
    });

    it('should reject a nonexistent ward', async () => {
      wardRepository.findOneBy.mockResolvedValue(
        null,
      );

      await expect(
        service.resubmitPost(
          ownerId,
          postId,
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('should reject a post without images', async () => {
      imageRepository.find.mockResolvedValue(
        [],
      );

      await expect(
        service.resubmitPost(
          ownerId,
          postId,
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('should reject a post without a cover image', async () => {
      imageRepository.find.mockResolvedValue([
        {
          id: '1',
          postId,
          filePath: 'test.jpg',
          isCover: false,
          displayOrder: 1,
        },
      ]);

      await expect(
        service.resubmitPost(
          ownerId,
          postId,
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('should reject a missing image file', async () => {
      mockFileStorageService
        .readImage
        .mockRejectedValue(
          new NotFoundException(),
        );

      await expect(
        service.resubmitPost(
          ownerId,
          postId,
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );

      expect(
        submissionRepository.save,
      ).not.toHaveBeenCalled();
    });

    it('should propagate a history persistence failure', async () => {
      historyRepository.save.mockRejectedValue(
        new Error('Database error'),
      );

      await expect(
        service.resubmitPost(
          ownerId,
          postId,
        ),
      ).rejects.toThrow('Database error');

      expect(
        dataSource.transaction,
      ).toHaveBeenCalledTimes(1);
    });
  });
});