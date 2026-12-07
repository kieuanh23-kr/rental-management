import { IsEnum } from 'class-validator';

import {
  RentalStatus,
} from '../../../common/enums';

export class UpdateRentalStatusDto {
  @IsEnum(RentalStatus, {
    message: 'Tình trạng cho thuê không hợp lệ.',
  })
  rentalStatus!: RentalStatus;
}