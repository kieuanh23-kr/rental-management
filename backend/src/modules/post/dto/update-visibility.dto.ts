import { IsEnum } from 'class-validator';

import {
  VisibilityStatus,
} from '../../../common/enums';

export class UpdateVisibilityDto {
  @IsEnum(VisibilityStatus, {
    message: 'Trạng thái hiển thị không hợp lệ.',
  })
  visibilityStatus!: VisibilityStatus;
}