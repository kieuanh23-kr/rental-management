import {
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import {
  RentalType,
  Amenity,
  Province,
  Ward,
} from '../../entities';

import { CatalogService } from './catalog.service';

import type {
  CatalogGroup,
} from './dto/catalog-query.dto';

describe('CatalogService', () => {
  let service: CatalogService;

  const mockRentalTypeRepository = {
    find: jest.fn(),
  };

  const mockAmenityRepository = {
    find: jest.fn(),
  };

  const mockProvinceRepository = {
    find: jest.fn(),
    findOneBy: jest.fn(),
  };

  const mockWardRepository = {
    find: jest.fn(),
  };

  const rentalTypes = [
    {
      id: '1',
      name: 'Phòng trọ',
    },
  ];

  const amenities = [
    {
      id: '1',
      name: 'Điều hòa',
    },
  ];

  const province = {
    id: '1',
    code: '01',
    name: 'Thành phố Hà Nội',
  };

  const wards = [
    {
      id: '1',
      provinceId: '1',
      code: '00004',
      name: 'Phường Ba Đình',
    },
  ];

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule =
      await Test.createTestingModule({
        providers: [
          CatalogService,
          {
            provide: getRepositoryToken(RentalType),
            useValue: mockRentalTypeRepository,
          },
          {
            provide: getRepositoryToken(Amenity),
            useValue: mockAmenityRepository,
          },
          {
            provide: getRepositoryToken(Province),
            useValue: mockProvinceRepository,
          },
          {
            provide: getRepositoryToken(Ward),
            useValue: mockWardRepository,
          },
        ],
      }).compile();

    service = module.get<CatalogService>(
      CatalogService,
    );

    mockRentalTypeRepository.find
      .mockResolvedValue(rentalTypes);

    mockAmenityRepository.find
      .mockResolvedValue(amenities);

    mockProvinceRepository.find
      .mockResolvedValue([province]);

    mockProvinceRepository.findOneBy
      .mockResolvedValue(province);

    mockWardRepository.find
      .mockResolvedValue(wards);
  });

  // ====================================================
  // 1. Service initialization
  // ====================================================

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // ====================================================
  // 2. Catalogs
  // ====================================================

  describe('getCatalogs', () => {
    it('should return all catalogs', async () => {
      await expect(
        service.getCatalogs(),
      ).resolves.toEqual({
        rentalTypes,
        amenities,
      });

      expect(
        mockRentalTypeRepository.find,
      ).toHaveBeenCalledTimes(1);

      expect(
        mockAmenityRepository.find,
      ).toHaveBeenCalledTimes(1);
    });

    it('should return rental types only', async () => {
      await expect(
        service.getCatalogs('rental-types'),
      ).resolves.toEqual({
        rentalTypes,
      });

      expect(
        mockAmenityRepository.find,
      ).not.toHaveBeenCalled();
    });

    it('should return amenities only', async () => {
      await expect(
        service.getCatalogs('amenities'),
      ).resolves.toEqual({
        amenities,
      });

      expect(
        mockRentalTypeRepository.find,
      ).not.toHaveBeenCalled();
    });

    it('should reject an invalid group', async () => {
      await expect(
        service.getCatalogs(
          'invalid' as CatalogGroup,
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ====================================================
  // 3. Rental types
  // ====================================================

  describe('getRentalTypes', () => {
    it('should return rental types ordered by id', async () => {
      await expect(
        service.getRentalTypes(),
      ).resolves.toEqual(rentalTypes);

      expect(
        mockRentalTypeRepository.find,
      ).toHaveBeenCalledWith({
        order: {
          id: 'ASC',
        },
      });
    });

    it('should return an empty array when unavailable', async () => {
      mockRentalTypeRepository.find
        .mockResolvedValue([]);

      await expect(
        service.getRentalTypes(),
      ).resolves.toEqual([]);
    });
  });

  // ====================================================
  // 4. Amenities
  // ====================================================

  describe('getAmenities', () => {
    it('should return amenities ordered by id', async () => {
      await expect(
        service.getAmenities(),
      ).resolves.toEqual(amenities);

      expect(
        mockAmenityRepository.find,
      ).toHaveBeenCalledWith({
        order: {
          id: 'ASC',
        },
      });
    });
  });

  // ====================================================
  // 5. Provinces
  // ====================================================

  describe('getProvinces', () => {
    it('should return provinces', async () => {
      await expect(
        service.getProvinces(),
      ).resolves.toEqual([province]);

      expect(
        mockProvinceRepository.find,
      ).toHaveBeenCalledWith({
        order: {
          name: 'ASC',
          id: 'ASC',
        },
      });
    });
  });

  // ====================================================
  // 6. Wards
  // ====================================================

  describe('getWardsByProvinceId', () => {
    it('should return wards belonging to the province', async () => {
      await expect(
        service.getWardsByProvinceId('1'),
      ).resolves.toEqual(wards);

      expect(
        mockProvinceRepository.findOneBy,
      ).toHaveBeenCalledWith({
        id: '1',
      });

      expect(
        mockWardRepository.find,
      ).toHaveBeenCalledWith({
        where: {
          provinceId: '1',
        },
        order: {
          name: 'ASC',
          id: 'ASC',
        },
      });
    });

    it('should return an empty array when province has no wards', async () => {
      mockWardRepository.find
        .mockResolvedValue([]);

      await expect(
        service.getWardsByProvinceId('1'),
      ).resolves.toEqual([]);
    });

    it('should reject a nonexistent province', async () => {
      mockProvinceRepository.findOneBy
        .mockResolvedValue(null);

      await expect(
        service.getWardsByProvinceId('999999'),
      ).rejects.toThrow(NotFoundException);

      expect(
        mockWardRepository.find,
      ).not.toHaveBeenCalled();
    });

    it.each([
      '',
      'abc',
      '0',
      '-1',
      '1.5',
      '01',
      '9223372036854775808',
      '99999999999999999999',
    ])(
      'should reject invalid province id: %s',
      async (provinceId) => {
        await expect(
          service.getWardsByProvinceId(provinceId),
        ).rejects.toThrow(BadRequestException);

        expect(
          mockProvinceRepository.findOneBy,
        ).not.toHaveBeenCalled();
      },
    );

    it('should accept the maximum PostgreSQL BIGINT id', async () => {
      const maxId = '9223372036854775807';

      mockProvinceRepository.findOneBy
        .mockResolvedValue(null);

      await expect(
        service.getWardsByProvinceId(maxId),
      ).rejects.toThrow(NotFoundException);

      expect(
        mockProvinceRepository.findOneBy,
      ).toHaveBeenCalledWith({
        id: maxId,
      });
    });
  });
});