import { Transform } from 'class-transformer';

import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

import {
  IsPositiveBigInt,
} from '../../../common/decorators/is-positive-bigint.decorator';

import {
  PostContentDto,
  parseJsonArray,
  parseIntegerValue,
} from './post-content.dto';

export class UpdatePostDto extends PostContentDto {
  @IsPositiveBigInt({
    message: 'Phiên bản nội dung không hợp lệ.',
  })
  contentVersion!: string;

  @Transform(({ value }) =>
    parseJsonArray(value),
  )
  @IsArray({
    message: 'Danh sách hình ảnh không hợp lệ.',
  })
  @ArrayMinSize(1, {
    message: 'Bài đăng phải có ít nhất một hình ảnh.',
  })
  @ArrayMaxSize(10, {
    message: 'Bài đăng chỉ được có tối đa 10 hình ảnh.',
  })
  @ArrayUnique({
    message: 'Danh sách hình ảnh không được trùng lặp.',
  })
  @IsString({
    each: true,
  })
  @Matches(
    /^(?:existing:[1-9][0-9]{0,18}|new:[0-9])$/,
    {
      each: true,
      message: 'Tham chiếu hình ảnh không hợp lệ.',
    },
  )
  imageRefs!: string[];

  @Transform(({ value }) =>
    parseIntegerValue(value),
  )
  @IsInt({
    message: 'Chỉ số ảnh đại diện phải là số nguyên.',
  })
  @Min(0)
  @Max(9)
  coverIndex!: number;
}