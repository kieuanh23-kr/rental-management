import {
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';

import { DataSource } from 'typeorm';

import {
  Account,
  RentalType,
  Province,
  Ward,
  Amenity,
  Post,
  PostImage,
  PostAmenity,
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
  ModerationAction,
  ModerationSubmissionType,
} from '../../common/enums';

import {
  FileStorageService,
  UploadedPostImage,
} from '../image/services/file-storage.service';

import { CreatePostDto } from './dto';
import { PostService } from './post.service';

describe('PostService', () => {
  let service: PostService;

  const mockAccountRepository = {
    findOneBy: jest.fn(),
  };

  const mockRentalTypeRepository = {
    findOneBy: jest.fn(),
  };

  const mockProvinceRepository = {
    findOneBy: jest.fn(),
  };

  const mockWardRepository = {
    findOneBy: jest.fn(),
  };

  const mockAmenityRepository = {
    findBy: jest.fn(),
  };

  const mockPostRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockPostImageRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockPostAmenityRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockSubmissionRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockHistoryRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const repositories = new Map<unknown, unknown>([
    [Account, mockAccountRepository],
    [RentalType, mockRentalTypeRepository],
    [Province, mockProvinceRepository],
    [Ward, mockWardRepository],
    [Amenity, mockAmenityRepository],
    [Post, mockPostRepository],
    [PostImage, mockPostImageRepository],
    [PostAmenity, mockPostAmenityRepository],
    [
      ModerationSubmission,
      mockSubmissionRepository,
    ],
    [
      ModerationHistory,
      mockHistoryRepository,
    ],
  ]);

  const mockManager = {
    getRepository: jest.fn(
      (entity: unknown) =>
        repositories.get(entity),
    ),
  };

  const mockDataSource = {
    transaction: jest.fn(),
  };

  const mockFileStorageService = {
    validateImageCount: jest.fn(),
    validateImage: jest.fn(),
    saveImage: jest.fn(),
    removeImage: jest.fn(),
  };

  const ownerId = '1';

  const createValidDto = (): CreatePostDto => ({
    rentalTypeId: '1',
    provinceId: '1',
    wardId: '10',

    title: 'Cho thuê phòng trọ đầy đủ tiện nghi',
    description:
      'Phòng trọ sạch sẽ, thoáng mát, có đầy đủ tiện nghi cơ bản.',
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

    amenityIds: ['1', '2'],
    coverIndex: 0,
  });

  const createFiles =
    (): UploadedPostImage[] => [
      {
        buffer: Buffer.from('mock-image-1'),
        mimetype: 'image/jpeg',
      },
      {
        buffer: Buffer.from('mock-image-2'),
        mimetype: 'image/png',
      },
    ];

  beforeEach(() => {
    jest.resetAllMocks();

    mockManager.getRepository.mockImplementation(
      (entity: unknown) =>
        repositories.get(entity),
    );

    mockDataSource.transaction.mockImplementation(
      async (callback) =>
        callback(mockManager),
    );

    mockAccountRepository.findOneBy
      .mockResolvedValue({
        id: ownerId,
        role: AccountRole.USER,
        status: AccountStatus.ACTIVE,
      });

    mockRentalTypeRepository.findOneBy
      .mockResolvedValue({ id: '1' });

    mockProvinceRepository.findOneBy
      .mockResolvedValue({ id: '1' });

    mockWardRepository.findOneBy
      .mockResolvedValue({
        id: '10',
        provinceId: '1',
      });

    mockAmenityRepository.findBy
      .mockResolvedValue([
        { id: '1' },
        { id: '2' },
      ]);

    mockPostRepository.create
      .mockImplementation((data) => data);

    mockPostRepository.save
      .mockImplementation(async (data) => ({
        ...data,
        id: '100',
        createdAt: new Date(),
        updatedAt: new Date(),
      }));

    mockPostImageRepository.create
      .mockImplementation((data) => data);

    mockPostImageRepository.save
      .mockImplementation(async (images) =>
        images.map(
          (image: PostImage, index: number) => ({
            ...image,
            id: String(index + 1),
          }),
        ),
      );

    mockPostAmenityRepository.create
      .mockImplementation((data) => data);

    mockPostAmenityRepository.save
      .mockImplementation(
        async (data) => data,
      );

    mockSubmissionRepository.create
      .mockImplementation((data) => data);

    mockSubmissionRepository.save
      .mockImplementation(async (data) => ({
        ...data,
        id: '200',
        submittedAt: new Date(),
      }));

    mockHistoryRepository.create
      .mockImplementation((data) => data);

    mockHistoryRepository.save
      .mockImplementation(async (data) => ({
        ...data,
        id: '300',
      }));

    mockFileStorageService.saveImage
      .mockResolvedValueOnce('image-1.jpg')
      .mockResolvedValueOnce('image-2.png');

    mockFileStorageService.removeImage
      .mockResolvedValue(undefined);

    service = new PostService(
      mockDataSource as unknown as DataSource,

      mockFileStorageService as unknown as
        FileStorageService,
    );
  });

  describe('createPost', () => {
    it('should create a post successfully', async () => {
      const result = await service.createPost(
        ownerId,
        createValidDto(),
        createFiles(),
      );

      expect(result.id).toBe('100');
      expect(result.ownerId).toBe(ownerId);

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

      expect(result.isDeleted).toBe(false);
      expect(result.contentVersion).toBe('1');
      expect(result.restrictionVersion).toBe('0');

      expect(
        mockDataSource.transaction,
      ).toHaveBeenCalledTimes(1);
    });

    it('should save images with correct order and cover', async () => {
      const dto = createValidDto();
      dto.coverIndex = 1;

      const result = await service.createPost(
        ownerId,
        dto,
        createFiles(),
      );

      expect(result.images).toEqual([
        {
          id: '1',
          imageUrl: '/api/images/1',
          isCover: false,
          displayOrder: 1,
        },
        {
          id: '2',
          imageUrl: '/api/images/2',
          isCover: true,
          displayOrder: 2,
        },
      ]);

      expect(
        mockFileStorageService.saveImage,
      ).toHaveBeenCalledTimes(2);
    });

    it('should save selected amenities', async () => {
      await service.createPost(
        ownerId,
        createValidDto(),
        createFiles(),
      );

      expect(
        mockPostAmenityRepository.save,
      ).toHaveBeenCalledWith([
        {
          postId: '100',
          amenityId: '1',
        },
        {
          postId: '100',
          amenityId: '2',
        },
      ]);
    });

    it('should allow creating a post without amenities', async () => {
      const dto = createValidDto();
      dto.amenityIds = [];

      await service.createPost(
        ownerId,
        dto,
        createFiles(),
      );

      expect(
        mockAmenityRepository.findBy,
      ).not.toHaveBeenCalled();

      expect(
        mockPostAmenityRepository.save,
      ).not.toHaveBeenCalled();
    });

    it('should create a NEW moderation submission', async () => {
      await service.createPost(
        ownerId,
        createValidDto(),
        createFiles(),
      );

      expect(
        mockSubmissionRepository.create,
      ).toHaveBeenCalledWith({
        postId: '100',
        submissionType:
          ModerationSubmissionType.NEW,
        submittedContentVersion: '1',
        reviewedAt: null,
      });
    });

    it('should create a SUBMIT moderation history', async () => {
      await service.createPost(
        ownerId,
        createValidDto(),
        createFiles(),
      );

      expect(
        mockHistoryRepository.create,
      ).toHaveBeenCalledWith({
        postId: '100',
        submissionId: '200',
        actorId: ownerId,
        action: ModerationAction.SUBMIT,

        previousState: null,

        newState: {
          moderationStatus:
            ModerationStatus.PENDING,
          visibilityStatus:
            VisibilityStatus.PUBLIC,
          restrictionStatus:
            RestrictionStatus.UNRESTRICTED,
          rentalStatus:
            RentalStatus.AVAILABLE,
          isDeleted: false,
        },

        reason: null,
        note: null,
      });
    });

    it('should reject a locked account', async () => {
      mockAccountRepository.findOneBy
        .mockResolvedValue({
          id: ownerId,
          role: AccountRole.USER,
          status: AccountStatus.LOCKED,
        });

      await expect(
        service.createPost(
          ownerId,
          createValidDto(),
          createFiles(),
        ),
      ).rejects.toBeInstanceOf(
        ForbiddenException,
      );

      expect(
        mockPostRepository.save,
      ).not.toHaveBeenCalled();
    });

    it('should reject an admin account', async () => {
      mockAccountRepository.findOneBy
        .mockResolvedValue({
          id: ownerId,
          role: AccountRole.ADMIN,
          status: AccountStatus.ACTIVE,
        });

      await expect(
        service.createPost(
          ownerId,
          createValidDto(),
          createFiles(),
        ),
      ).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });

    it('should reject a nonexistent account', async () => {
      mockAccountRepository.findOneBy
        .mockResolvedValue(null);

      await expect(
        service.createPost(
          ownerId,
          createValidDto(),
          createFiles(),
        ),
      ).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });

    it('should reject a nonexistent rental type', async () => {
      mockRentalTypeRepository.findOneBy
        .mockResolvedValue(null);

      await expect(
        service.createPost(
          ownerId,
          createValidDto(),
          createFiles(),
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('should reject a nonexistent province', async () => {
      mockProvinceRepository.findOneBy
        .mockResolvedValue(null);

      await expect(
        service.createPost(
          ownerId,
          createValidDto(),
          createFiles(),
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('should reject a ward outside the selected province', async () => {
      mockWardRepository.findOneBy
        .mockResolvedValue(null);

      await expect(
        service.createPost(
          ownerId,
          createValidDto(),
          createFiles(),
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );

      expect(
        mockWardRepository.findOneBy,
      ).toHaveBeenCalledWith({
        id: '10',
        provinceId: '1',
      });
    });

    it('should reject nonexistent amenities', async () => {
      mockAmenityRepository.findBy
        .mockResolvedValue([
          { id: '1' },
        ]);

      await expect(
        service.createPost(
          ownerId,
          createValidDto(),
          createFiles(),
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('should reject duplicate amenities', async () => {
      const dto = createValidDto();
      dto.amenityIds = ['1', '1'];

      await expect(
        service.createPost(
          ownerId,
          dto,
          createFiles(),
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it.each([-1, 2, 0.5, NaN])(
      'should reject invalid cover index %s',
      async (coverIndex) => {
        const dto = createValidDto();
        dto.coverIndex = coverIndex;

        await expect(
          service.createPost(
            ownerId,
            dto,
            createFiles(),
          ),
        ).rejects.toBeInstanceOf(
          BadRequestException,
        );

        expect(
          mockDataSource.transaction,
        ).not.toHaveBeenCalled();
      },
    );

    it('should reject invalid image count', async () => {
      mockFileStorageService.validateImageCount
        .mockImplementationOnce(() => {
          throw new BadRequestException(
            'Invalid image count',
          );
        });

      await expect(
        service.createPost(
          ownerId,
          createValidDto(),
          [],
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );

      expect(
        mockDataSource.transaction,
      ).not.toHaveBeenCalled();
    });

    it('should validate all images before saving files', async () => {
      mockFileStorageService.validateImage
        .mockImplementationOnce(() => undefined)
        .mockImplementationOnce(() => {
          throw new BadRequestException(
            'Invalid image',
          );
        });

      await expect(
        service.createPost(
          ownerId,
          createValidDto(),
          createFiles(),
        ),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );

      expect(
        mockFileStorageService.saveImage,
      ).not.toHaveBeenCalled();
    });

    it('should cleanup saved files when image storage fails', async () => {
      mockFileStorageService.saveImage
        .mockReset()
        .mockResolvedValueOnce('image-1.jpg')
        .mockRejectedValueOnce(
          new Error('Storage failed'),
        );

      await expect(
        service.createPost(
          ownerId,
          createValidDto(),
          createFiles(),
        ),
      ).rejects.toThrow('Storage failed');

      expect(
        mockFileStorageService.removeImage,
      ).toHaveBeenCalledTimes(1);

      expect(
        mockFileStorageService.removeImage,
      ).toHaveBeenCalledWith('image-1.jpg');

      expect(
        mockSubmissionRepository.save,
      ).not.toHaveBeenCalled();
    });

    it('should cleanup all saved files when database persistence fails', async () => {
      mockHistoryRepository.save
        .mockRejectedValueOnce(
          new Error('Database failed'),
        );

      await expect(
        service.createPost(
          ownerId,
          createValidDto(),
          createFiles(),
        ),
      ).rejects.toThrow('Database failed');

      expect(
        mockFileStorageService.removeImage,
      ).toHaveBeenCalledTimes(2);

      expect(
        mockFileStorageService.removeImage,
      ).toHaveBeenCalledWith('image-1.jpg');

      expect(
        mockFileStorageService.removeImage,
      ).toHaveBeenCalledWith('image-2.png');
    });

    it('should not remove files after successful creation', async () => {
      await service.createPost(
        ownerId,
        createValidDto(),
        createFiles(),
      );

      expect(
        mockFileStorageService.removeImage,
      ).not.toHaveBeenCalled();
    });
  });
});