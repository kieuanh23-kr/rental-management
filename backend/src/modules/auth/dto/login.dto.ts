import { Transform } from 'class-transformer';

import {
  IsString,
  IsNotEmpty,
  IsEmail,
  MaxLength,
} from 'class-validator';

import {
  AUTH_EMAIL_MAX_LENGTH,
  AUTH_PASSWORD_MAX_BYTES,
} from '../../../common/constants';

import { MaxBytes } from '../../../common/decorators/max-bytes.decorator';

export class LoginDto {
  @Transform(({ value }) =>
    typeof value === 'string'
      ? value.trim().toLowerCase()
      : value,
  )
  @IsString({
    message: 'Email phải là chuỗi ký tự.',
  })
  @IsNotEmpty({
    message: 'Email không được để trống.',
  })
  @IsEmail(
    {},
    {
      message: 'Email không đúng định dạng.',
    },
  )
  @MaxLength(AUTH_EMAIL_MAX_LENGTH, {
    message: 'Email không được vượt quá 254 ký tự.',
  })
  email: string;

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