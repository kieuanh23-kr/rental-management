import { Type } from 'class-transformer';
import { IsInt, Min, Max } from 'class-validator';

import {
  PAGINATION_DEFAULT_PAGE,
  PAGINATION_DEFAULT_LIMIT,
  PAGINATION_MIN_PAGE,
  PAGINATION_MIN_LIMIT,
  PAGINATION_MAX_LIMIT,
} from '../constants';

export class PaginationDto {
  @Type(() => Number)
  @IsInt()
  @Min(PAGINATION_MIN_PAGE)
  page: number = PAGINATION_DEFAULT_PAGE;

  @Type(() => Number)
  @IsInt()
  @Min(PAGINATION_MIN_LIMIT)
  @Max(PAGINATION_MAX_LIMIT)
  limit: number = PAGINATION_DEFAULT_LIMIT;
}