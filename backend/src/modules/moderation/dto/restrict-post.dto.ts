import { Transform } from 'class-transformer';

import {
  IsString,
  IsNotEmpty,
  MaxLength,
} from 'class-validator';

import { ModerationVersionDto } from './moderation-version.dto';

export class RestrictPostDto
  extends ModerationVersionDto
{
  @Transform(({ value }) =>
    typeof value === 'string'
      ? value.trim()
      : value,
  )
  @IsString({
    message: 'Lý do hạn chế phải là chuỗi ký tự.',
  })
  @IsNotEmpty({
    message: 'Lý do hạn chế không được để trống.',
  })
  @MaxLength(1000, {
    message: 'Lý do hạn chế không được vượt quá 1000 ký tự.',
  })
  reason!: string;
}