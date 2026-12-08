import { Transform } from 'class-transformer';

import {
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

import { ReviewVersionDto } from './moderation-version.dto';

export class ApprovePostDto
  extends ReviewVersionDto
{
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