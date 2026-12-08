import { Transform } from 'class-transformer';

import {
  IsOptional,
  IsString,
  IsEnum,
  MaxLength,
} from 'class-validator';

import {
  VisibilityStatus,
  RestrictionStatus,
  RentalStatus,
} from '../../../common/enums';

import { IsPositiveBigInt } from '../../../common/decorators/is-positive-bigint.decorator';

import { PostHistoryQueryDto } from '../../post/dto';

export class ModerationListBaseDto
  extends PostHistoryQueryDto
{
  @Transform(({ value }) =>
    typeof value === 'string'
      ? value.trim() || undefined
      : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(254)
  keyword?: string;

  @IsOptional()
  @IsPositiveBigInt()
  rentalTypeId?: string;

  @IsOptional()
  @IsPositiveBigInt()
  provinceId?: string;

  @IsOptional()
  @IsPositiveBigInt()
  wardId?: string;

  @IsOptional()
  @IsEnum(VisibilityStatus)
  visibilityStatus?: VisibilityStatus;

  @IsOptional()
  @IsEnum(RestrictionStatus)
  restrictionStatus?: RestrictionStatus;

  @IsOptional()
  @IsEnum(RentalStatus)
  rentalStatus?: RentalStatus;
}