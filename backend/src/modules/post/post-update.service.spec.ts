import {
  BadRequestException,
  ConflictException,
  NotFoundException,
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
} from '../image/services/file-storage.service';

import { UpdatePostDto } from './dto';
import { PostService } from './post.service';

describe('PostService - Update', () => {
  let service: PostService;
  let currentPost: Post;

  const accountRepository = {
    findOneBy: jest.fn(),
  };

  const catalogRepository = {
    findOneBy: jest.fn(),
    findBy: jest.fn(),
  };

  const postRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
  };

  const imageRepository = {
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
  };

  const amenityRepository = {
    findBy: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
  };

  const submissionRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const historyRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const repositories =
    new Map<unknown, unknown>([
      [Account, accountRepository],
      [RentalType, catalogRepository],
      [Province, catalogRepository],
      [Ward, catalogRepository],
      [Amenity, catalogRepository],
      [Post, postRepository],
      [PostImage, imageRepository],
      [PostAmenity, amenityRepository],
      [
        ModerationSubmission,
        submissionRepository,
      ],
      [
        ModerationHistory,
        historyRepository,
      ],
    ]);

  const manager = {
    getRepository: jest.fn(),
  };

  const dataSource = {
    transaction: jest.fn(),
  };

  const storage = {
    validateImageCount: jest.fn(),
    validateImage: jest.fn(),
    saveImage: jest.fn(),
    removeImage: jest.fn(),
  };

  const ownerId = '1';
  const postId = '100';

  const createDto = (): UpdatePostDto => ({
    rentalTypeId: '1',
    provinceId: '1',
    wardId: '10',

    title: 'Cho thue phong tro',
    description:
      'Phong tro sach se va day du tien nghi co ban.',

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

    amenityIds: ['1'],

    contentVersion: '1',
    imageRefs: ['existing:10'],
    coverIndex: 0,
  });

  const oldImage = {
    id: '10',
    postId,

    filePath: 'old-image.jpg',
    displayOrder: 1,
    isCover: true,
  };

  const newFile = {
    buffer: Buffer.from('test-image'),
    mimetype: 'image/jpeg',
  };

  beforeEach(() => {
    jest.resetAllMocks();

    currentPost = {
      ...createDto(),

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

      restrictionVersion: '0',

      createdAt: new Date(),
      updatedAt: new Date(),
    } as unknown as Post;

    manager.getRepository
      .mockImplementation(
        (entity: unknown) =>
          repositories.get(entity),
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

    catalogRepository.findOneBy
      .mockResolvedValue({
        id: '1',
      });

    catalogRepository.findBy
      .mockResolvedValue([
        { id: '1' },
      ]);

    postRepository.findOne
      .mockResolvedValue(currentPost);

    postRepository.save
      .mockImplementation(
        async (post) => post,
      );

    imageRepository.find
      .mockResolvedValue([oldImage]);

    imageRepository.create
      .mockImplementation(
        (data) => data,
      );

    imageRepository.save
      .mockImplementation(
        async (images) =>
          images.map(
            (
              image: PostImage,
              index: number,
            ) => ({
              ...image,
              id: String(20 + index),
            }),
          ),
      );

    amenityRepository.findBy
      .mockResolvedValue([
        {
          postId,
          amenityId: '1',
        },
      ]);

    amenityRepository.create
      .mockImplementation(
        (data) => data,
      );

    submissionRepository.create
      .mockImplementation(
        (data) => data,
      );

    submissionRepository.save
      .mockImplementation(
        async (data) => ({
          ...data,
          id: '300',
        }),
      );

    historyRepository.create
      .mockImplementation(
        (data) => data,
      );

    storage.saveImage
      .mockResolvedValue(
        'new-image.jpg',
      );

    storage.removeImage
      .mockResolvedValue(undefined);

    service = new PostService(
      dataSource as unknown as DataSource,

      storage as unknown as
        FileStorageService,
    );
  });

  it('should not update unchanged content', async () => {
    const result = await service.updatePost(
      ownerId,
      postId,
      createDto(),
      [],
    );

    expect(result.contentChanged).toBe(false);
    expect(result.contentVersion).toBe('1');

    expect(
      postRepository.save,
    ).not.toHaveBeenCalled();

    expect(
      submissionRepository.save,
    ).not.toHaveBeenCalled();
  });

  it('should treat equivalent numeric values as unchanged', async () => {
    const dto = createDto();
    dto.area = '25.5';

    const result = await service.updatePost(
      ownerId,
      postId,
      dto,
      [],
    );

    expect(result.contentChanged).toBe(false);
    expect(result.contentVersion).toBe('1');
  });

  it('should update a pending post without resubmission', async () => {
    const dto = createDto();
    dto.title = 'Cho thue phong tro moi';

    const result = await service.updatePost(
      ownerId,
      postId,
      dto,
      [],
    );

    expect(result.contentChanged).toBe(true);
    expect(result.contentVersion).toBe('2');

    expect(result.moderationStatus).toBe(
      ModerationStatus.PENDING,
    );

    expect(
      submissionRepository.save,
    ).not.toHaveBeenCalled();

    expect(
      historyRepository.save,
    ).not.toHaveBeenCalled();
  });

  it.each([
    [
      ModerationStatus.APPROVED,
      RestrictionStatus.UNRESTRICTED,
      ModerationSubmissionType.EDITED,
    ],
    [
      ModerationStatus.REJECTED,
      RestrictionStatus.UNRESTRICTED,
      ModerationSubmissionType.REJECTED_REVIEW,
    ],
    [
      ModerationStatus.APPROVED,
      RestrictionStatus.RESTRICTED,
      ModerationSubmissionType.RESTRICTED_REVIEW,
    ],
    [
      ModerationStatus.REJECTED,
      RestrictionStatus.RESTRICTED,
      ModerationSubmissionType.RESTRICTED_REVIEW,
    ],
  ])(
    'should resubmit changed %s and %s post',
    async (
      moderationStatus,
      restrictionStatus,
      submissionType,
    ) => {
      currentPost.moderationStatus =
        moderationStatus;

      currentPost.restrictionStatus =
        restrictionStatus;

      const dto = createDto();
      dto.rentPrice = '3000000';

      const result =
        await service.updatePost(
          ownerId,
          postId,
          dto,
          [],
        );

      expect(result.moderationStatus).toBe(
        ModerationStatus.PENDING,
      );

      expect(result.restrictionStatus).toBe(
        restrictionStatus,
      );

      expect(result.contentVersion).toBe('2');

      expect(
        result.moderationResubmitted,
      ).toBe(true);

      expect(
        submissionRepository.create,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          postId,
          submissionType,
          submittedContentVersion: '2',
        }),
      );

      expect(
        historyRepository.create,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          action:
            ModerationAction.RESUBMIT,

          previousState:
            expect.objectContaining({
              moderationStatus,
              restrictionStatus,
            }),

          newState:
            expect.objectContaining({
              moderationStatus:
                ModerationStatus.PENDING,
            }),
        }),
      );
    },
  );

  it('should preserve independent post statuses', async () => {
    currentPost.visibilityStatus =
      VisibilityStatus.HIDDEN;

    currentPost.rentalStatus =
      RentalStatus.RENTED;

    currentPost.restrictionVersion = '3';

    const dto = createDto();
    dto.rentPrice = '3500000';

    const result = await service.updatePost(
      ownerId,
      postId,
      dto,
      [],
    );

    expect(result.visibilityStatus).toBe(
      VisibilityStatus.HIDDEN,
    );

    expect(result.rentalStatus).toBe(
      RentalStatus.RENTED,
    );

    expect(
      result.restrictionVersion,
    ).toBe('3');
  });

  it('should reject stale content version', async () => {
    currentPost.contentVersion = '2';

    await expect(
      service.updatePost(
        ownerId,
        postId,
        createDto(),
        [],
      ),
    ).rejects.toBeInstanceOf(
      ConflictException,
    );

    expect(
      postRepository.save,
    ).not.toHaveBeenCalled();
  });

  it('should reject unavailable posts', async () => {
    postRepository.findOne
      .mockResolvedValue(null);

    await expect(
      service.updatePost(
        ownerId,
        postId,
        createDto(),
        [],
      ),
    ).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('should reject images from another post', async () => {
    const dto = createDto();
    dto.imageRefs = ['existing:999'];

    await expect(
      service.updatePost(
        ownerId,
        postId,
        dto,
        [],
      ),
    ).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('should reject unreferenced new files', async () => {
    await expect(
      service.updatePost(
        ownerId,
        postId,
        createDto(),
        [newFile],
      ),
    ).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('should add a new image', async () => {
    const dto = createDto();

    dto.imageRefs = [
      'existing:10',
      'new:0',
    ];

    dto.coverIndex = 1;

    const result = await service.updatePost(
      ownerId,
      postId,
      dto,
      [newFile],
    );

    expect(result.images).toHaveLength(2);

    expect(
      result.images[1].isCover,
    ).toBe(true);

    expect(result.contentVersion).toBe('2');

    expect(
      storage.removeImage,
    ).not.toHaveBeenCalled();
  });

  it('should replace an existing image', async () => {
    const dto = createDto();

    dto.imageRefs = ['new:0'];

    await service.updatePost(
      ownerId,
      postId,
      dto,
      [newFile],
    );

    expect(
      storage.removeImage,
    ).toHaveBeenCalledWith(
      'old-image.jpg',
    );
  });

  it('should cleanup new files when update fails', async () => {
    const dto = createDto();
    dto.imageRefs = ['new:0'];

    postRepository.save
      .mockRejectedValueOnce(
        new Error('Database failed'),
      );

    await expect(
      service.updatePost(
        ownerId,
        postId,
        dto,
        [newFile],
      ),
    ).rejects.toThrow(
      'Database failed',
    );

    expect(
      storage.removeImage,
    ).toHaveBeenCalledWith(
      'new-image.jpg',
    );

    expect(
      storage.removeImage,
    ).not.toHaveBeenCalledWith(
      'old-image.jpg',
    );
  });

  it('should update changed amenities', async () => {
    const dto = createDto();
    dto.amenityIds = [];

    const result = await service.updatePost(
      ownerId,
      postId,
      dto,
      [],
    );

    expect(result.contentVersion).toBe('2');

    expect(
      amenityRepository.delete,
    ).toHaveBeenCalledWith({
      postId,
    });
  });
});