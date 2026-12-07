import { Transform } from 'class-transformer';

import {
  IsString,
  IsNotEmpty,
  MaxLength,
} from 'class-validator';

import {
  AUTH_USERNAME_MAX_LENGTH,
  AUTH_PASSWORD_MAX_BYTES,
} from '../../../common/constants';

import { MaxBytes } from '../../../common/decorators/max-bytes.decorator';

export class AdminLoginDto {
  @Transform(({ value }) =>
    typeof value === 'string'
      ? value.trim()
      : value,
  )
  @IsString({
    message: 'Tên đăng nhập phải là chuỗi ký tự.',
  })
  @IsNotEmpty({
    message: 'Tên đăng nhập không được để trống.',
  })
  @MaxLength(AUTH_USERNAME_MAX_LENGTH, {
    message:
      'Tên đăng nhập không được vượt quá 32 ký tự.',
  })
  username: string;

  @IsString({
    message: 'Mật khẩu phải là chuỗi ký tự.',
  })
  @IsNotEmpty({
    message: 'Mật khẩu không được để trống.',
  })
  @MaxBytes(AUTH_PASSWORD_MAX_BYTES, {
    message: 'Mật khẩu không được vượt quá 72 byte.',
  })
  password: string;
}