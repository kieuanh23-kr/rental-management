import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  RentalType,
  Amenity,
  Province,
  Ward,
} from '../../entities';

import type {
  CatalogGroup,
} from './dto/catalog-query.dto';

@Injectable()
export class CatalogService {
  constructor(
    @InjectRepository(RentalType)
    private readonly rentalTypeRepository:
      Repository<RentalType>,

    @InjectRepository(Amenity)
    private readonly amenityRepository:
      Repository<Amenity>,

    @InjectRepository(Province)
    private readonly provinceRepository:
      Repository<Province>,

    @InjectRepository(Ward)
    private readonly wardRepository:
      Repository<Ward>,
  ) {}

  // ====================================================
  // 1. Truy xuất danh mục dùng chung
  // API-COM-001
  // ====================================================

  async getCatalogs(group?: CatalogGroup) {
    if (group === 'rental-types') {
      return {
        rentalTypes: await this.getRentalTypes(),
      };
    }

    if (group === 'amenities') {
      return {
        amenities: await this.getAmenities(),
      };
    }

    if (group !== undefined) {
      throw new BadRequestException(
        'Nhóm danh mục không hợp lệ.',
      );
    }

    const [rentalTypes, amenities] = await Promise.all([
      this.getRentalTypes(),
      this.getAmenities(),
    ]);

    return {
      rentalTypes,
      amenities,
    };
  }

  // ====================================================
  // 2. Truy xuất loại hình nhà trọ
  // ====================================================

  async getRentalTypes(): Promise<RentalType[]> {
    return this.rentalTypeRepository.find({
      order: {
        id: 'ASC',
      },
    });
  }

  // ====================================================
  // 3. Truy xuất tiện ích
  // ====================================================

  async getAmenities(): Promise<Amenity[]> {
    return this.amenityRepository.find({
      order: {
        id: 'ASC',
      },
    });
  }

  // ====================================================
  // 4. Truy xuất tỉnh/thành phố
  // API-COM-002
  // ====================================================

  async getProvinces(): Promise<Province[]> {
    return this.provinceRepository.find({
      order: {
        name: 'ASC',
        id: 'ASC',
      },
    });
  }

  // ====================================================
  // 5. Truy xuất xã/phường theo tỉnh/thành phố
  // API-COM-003
  // ====================================================

  async getWardsByProvinceId(
    provinceId: string,
  ): Promise<Ward[]> {
    if (!this.isValidId(provinceId)) {
      throw new BadRequestException(
        'Mã tỉnh/thành phố không hợp lệ.',
      );
    }

    const province =
      await this.provinceRepository.findOneBy({
        id: provinceId,
      });

    if (!province) {
      throw new NotFoundException(
        'Không tìm thấy tỉnh/thành phố.',
      );
    }

    return this.wardRepository.find({
      where: {
        provinceId,
      },
      order: {
        name: 'ASC',
        id: 'ASC',
      },
    });
  }

  // ====================================================
  // 6. Kiểm tra ID kiểu PostgreSQL BIGINT
  // ====================================================

  private isValidId(value: string): boolean {
    const maxBigInt = '9223372036854775807';

    if (!/^[1-9][0-9]{0,18}$/.test(value)) {
      return false;
    }

    return (
      value.length < maxBigInt.length ||
      value <= maxBigInt
    );
  }
}