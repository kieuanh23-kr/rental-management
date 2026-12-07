import { Transform } from 'class-transformer';

import {
  IsInt,
  Min,
  Max,
} from 'class-validator';

import {
  PostContentDto,
  parseIntegerValue,
} from './post-content.dto';

export class CreatePostDto extends PostContentDto {
  @Transform(({ value }) =>
    parseIntegerValue(value),
  )
  @IsInt({
    message: 'Chỉ số ảnh đại diện phải là số nguyên.',
  })
  @Min(0, {
    message: 'Chỉ số ảnh đại diện không hợp lệ.',
  })
  @Max(9, {
    message: 'Chỉ số ảnh đại diện không hợp lệ.',
  })
  coverIndex!: number;
}