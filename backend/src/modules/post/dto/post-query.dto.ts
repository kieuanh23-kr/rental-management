import { Transform } from 'class-transformer';

import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import {
  ModerationStatus,
  VisibilityStatus,
  RestrictionStatus,
  RentalStatus,
} from '../../../common/enums';

import {
  IsPositiveBigInt,
} from '../../../common/decorators/is-positive-bigint.decorator';

import {
  parseIntegerValue,
} from './post-content.dto';

export class PostQueryDto {
  // Tìm kiếm theo tiêu đề
  @Transform(({ value }) =>
    typeof value === 'string'
      ? value.trim()
      : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(150)
  keyword?: string;

  @IsOptional()
  @IsPositiveBigInt({
    message: 'Loại hình nhà trọ không hợp lệ.',
  })
  rentalTypeId?: string;

  @IsOptional()
  @IsEnum(ModerationStatus, {
    message: 'Trạng thái kiểm duyệt không hợp lệ.',
  })
  moderationStatus?: ModerationStatus;

  @IsOptional()
  @IsEnum(VisibilityStatus, {
    message: 'Trạng thái hiển thị không hợp lệ.',
  })
  visibilityStatus?: VisibilityStatus;

  @IsOptional()
  @IsEnum(RestrictionStatus, {
    message: 'Trạng thái hạn chế không hợp lệ.',
  })
  restrictionStatus?: RestrictionStatus;

  @IsOptional()
  @IsEnum(RentalStatus, {
    message: 'Tình trạng cho thuê không hợp lệ.',
  })
  rentalStatus?: RentalStatus;

  // Phân trang
  @Transform(({ value }) =>
    parseIntegerValue(value),
  )
  @IsInt({
    message: 'Số trang phải là số nguyên.',
  })
  @Min(1)
  @Max(2147483647)
  page: number = 1;

  @Transform(({ value }) =>
    parseIntegerValue(value),
  )
  @IsInt({
    message: 'Số lượng bản ghi phải là số nguyên.',
  })
  @Min(1)
  @Max(100, {
    message: 'Mỗi trang chỉ được tối đa 100 bản ghi.',
  })
  limit: number = 10;
}