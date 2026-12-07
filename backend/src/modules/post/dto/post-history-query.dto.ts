import { Type } from 'class-transformer';
import {
  IsInt,
  Min,
  Max,
} from 'class-validator';

export class PostHistoryQueryDto {
  @Type(() => Number)
  @IsInt({
    message: 'Số trang phải là số nguyên.',
  })
  @Min(1, {
    message: 'Số trang phải lớn hơn hoặc bằng 1.',
  })
  page: number = 1;

  @Type(() => Number)
  @IsInt({
    message: 'Số lượng bản ghi phải là số nguyên.',
  })
  @Min(1, {
    message: 'Số lượng bản ghi phải lớn hơn hoặc bằng 1.',
  })
  @Max(100, {
    message: 'Số lượng bản ghi không được vượt quá 100.',
  })
  limit: number = 10;
}