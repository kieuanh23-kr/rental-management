import {
  IsIn,
  IsOptional,
} from 'class-validator';

export type CatalogGroup =
  | 'rental-types'
  | 'amenities';

export class CatalogQueryDto {
  @IsOptional()
  @IsIn(['rental-types', 'amenities'], {
    message: 'Nhóm danh mục không hợp lệ.',
  })
  group?: CatalogGroup;
}