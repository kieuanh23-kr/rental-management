import {
  Transform,
  Type,
} from 'class-transformer';

import {
  IsIn,
  IsArray,
  IsObject,
  IsString,
  IsNotEmpty,
  IsOptional,
  MaxLength,
  ArrayMinSize,
  ArrayMaxSize,
  ArrayUnique,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

import { ModerationAction } from '../../../common/enums';

import { IsPositiveBigInt } from '../../../common/decorators/is-positive-bigint.decorator';

import { ReviewVersionDto } from './moderation-version.dto';

export class BulkReviewItemDto
  extends ReviewVersionDto
{
  @IsPositiveBigInt()
  postId!: string;
}

export class BulkReviewDto {
  @IsIn([
    ModerationAction.APPROVE,
    ModerationAction.REJECT,
  ], {
    message: 'Thao tác kiểm duyệt hàng loạt không hợp lệ.',
  })
  action!:
    | ModerationAction.APPROVE
    | ModerationAction.REJECT;

  @IsArray({
    message: 'Danh sách bài đăng không hợp lệ.',
  })
  @ArrayMinSize(1, {
    message: 'Phải lựa chọn ít nhất một bài đăng.',
  })
  @ArrayMaxSize(100, {
    message: 'Chỉ được kiểm duyệt tối đa 100 bài đăng mỗi lần.',
  })
  @ArrayUnique(
    (item: BulkReviewItemDto) => item?.postId,
    {
      message: 'Danh sách bài đăng không được trùng lặp.',
    },
  )
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => BulkReviewItemDto)
  items!: BulkReviewItemDto[];

  @Transform(({ value }) =>
    typeof value === 'string'
      ? value.trim()
      : value,
  )
  @ValidateIf(
    (dto) =>
      dto.action === ModerationAction.REJECT ||
      dto.reason !== undefined,
  )
  @IsString({
    message: 'Lý do từ chối phải là chuỗi ký tự.',
  })
  @IsNotEmpty({
    message: 'Lý do từ chối không được để trống.',
  })
  @MaxLength(1000, {
    message: 'Lý do từ chối không được vượt quá 1000 ký tự.',
  })
  reason?: string;

  @Transform(({ value }) =>
    typeof value === 'string'
      ? value.trim() || undefined
      : value,
  )
  @IsOptional()
  @IsString({
    message: 'Ghi chú phải là chuỗi ký tự.',
  })
  @MaxLength(1000, {
    message: 'Ghi chú không được vượt quá 1000 ký tự.',
  })
  note?: string;
}