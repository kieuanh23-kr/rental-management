import {
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';

import {
  Test,
  TestingModule,
} from '@nestjs/testing';

import {
  getRepositoryToken,
} from '@nestjs/typeorm';

import { PostImage } from '../../entities';

import {
  AccountRole,
  AccountStatus,
  ModerationStatus,
  VisibilityStatus,
  RestrictionStatus,
  RentalStatus,
} from '../../common/enums';

import {
  createInitialPostState,
} from '../../common/utils/post-state.util';

import { ImageService } from './image.service';

import {
  FileStorageService,
} from './services/file-storage.service';

describe('ImageService', () => {
  let service: ImageService;

  const mockImageRepository = {
    findOne: jest.fn(),
  };

  const mockFileStorageService = {
    readImage: jest.fn(),
  };

  const storedImage = {
    buffer: Buffer.from([0xff, 0xd8, 0xff]),
    contentType: 'image/jpeg',
  };

  const owner = {
    accountId: '10',
    role: AccountRole.USER,
  };

  const otherUser = {
    accountId: '20',
    role: AccountRole.USER,
  };

  const admin = {
    accountId: '30',
    role: AccountRole.ADMIN,
  };

  const createImage = () => ({
    id: '1',

    filePath:
      '550e8400-e29b-41d4-a716-446655440000.jpg',

    post: {
      ...createInitialPostState(),

      id: '1',
      ownerId: '10',

      moderationStatus:
        ModerationStatus.APPROVED,

      owner: {
        id: '10',
        status: AccountStatus.ACTIVE,
      },
    },
  });

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule =
      await Test.createTestingModule({
        providers: [
          ImageService,
          {
            provide:
              getRepositoryToken(PostImage),
            useValue: mockImageRepository,
          },
          {
            provide: FileStorageService,
            useValue: mockFileStorageService,
          },
        ],
      }).compile();

    service = module.get(ImageService);

    mockImageRepository.findOne
      .mockResolvedValue(createImage());

    mockFileStorageService.readImage
      .mockResolvedValue(storedImage);
  });

  it('should allow guest to view public images', async () => {
    await expect(
      service.getImage('1'),
    ).resolves.toEqual(storedImage);
  });

  it('should allow another user to view public images', async () => {
    await expect(
      service.getImage('1', otherUser),
    ).resolves.toEqual(storedImage);
  });

  it('should allow owner to view pending post images', async () => {
    const image = createImage();

    image.post.moderationStatus =
      ModerationStatus.PENDING;

    mockImageRepository.findOne
      .mockResolvedValue(image);

    await expect(
      service.getImage('1', owner),
    ).resolves.toEqual(storedImage);
  });

  it('should allow admin to view deleted post images', async () => {
    const image = createImage();

    image.post.isDeleted = true;

    mockImageRepository.findOne
      .mockResolvedValue(image);

    await expect(
      service.getImage('1', admin),
    ).resolves.toEqual(storedImage);
  });

  it('should reject owner of a deleted post', async () => {
    const image = createImage();

    image.post.isDeleted = true;

    mockImageRepository.findOne
      .mockResolvedValue(image);

    await expect(
      service.getImage('1', owner),
    ).rejects.toThrow(NotFoundException);
  });

  it.each([
    {
      moderationStatus:
        ModerationStatus.PENDING,
    },
    {
      moderationStatus:
        ModerationStatus.REJECTED,
    },
    {
      visibilityStatus:
        VisibilityStatus.HIDDEN,
    },
    {
      restrictionStatus:
        RestrictionStatus.RESTRICTED,
    },
    {
      rentalStatus:
        RentalStatus.RENTED,
    },
    {
      isDeleted: true,
    },
  ])(
    'should reject public access for %j',
    async (overrides) => {
      const image = createImage();

      mockImageRepository.findOne
        .mockResolvedValue({
          ...image,
          post: {
            ...image.post,
            ...overrides,
          },
        });

      await expect(
        service.getImage('1', otherUser),
      ).rejects.toThrow(NotFoundException);

      expect(
        mockFileStorageService.readImage,
      ).not.toHaveBeenCalled();
    },
  );

  it('should reject public images when owner is locked', async () => {
    const image = createImage();

    mockImageRepository.findOne
      .mockResolvedValue({
        ...image,
        post: {
          ...image.post,
          owner: {
            ...image.post.owner,
            status: AccountStatus.LOCKED,
          },
        },
      });

    await expect(
      service.getImage('1'),
    ).rejects.toThrow(NotFoundException);
  });

  it('should reject nonexistent images', async () => {
    mockImageRepository.findOne
      .mockResolvedValue(null);

    await expect(
      service.getImage('999999'),
    ).rejects.toThrow(NotFoundException);
  });

  it.each([
    'abc',
    '0',
    '-1',
    '9223372036854775808',
  ])(
    'should reject invalid image id %s',
    async (imageId) => {
      await expect(
        service.getImage(imageId),
      ).rejects.toThrow(BadRequestException);

      expect(
        mockImageRepository.findOne,
      ).not.toHaveBeenCalled();
    },
  );
});