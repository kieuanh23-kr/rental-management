import { Transform } from 'class-transformer';

import {
  IsString,
  IsNotEmpty,
  MaxLength,
} from 'class-validator';

import { ReviewVersionDto } from './moderation-version.dto';

export class RejectPostDto
  extends ReviewVersionDto
{
  @Transform(({ value }) =>
    typeof value === 'string'
      ? value.trim()
      : value,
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
  reason!: string;
}