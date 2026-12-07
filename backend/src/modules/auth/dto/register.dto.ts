import { Transform } from 'class-transformer';

import {
  IsString,
  IsNotEmpty,
  IsEmail,
  IsEnum,
  IsOptional,
  MaxLength,
  MinLength,
  Matches,
} from 'class-validator';

import {
  AUTH_FULL_NAME_MAX_LENGTH,
  AUTH_EMAIL_MAX_LENGTH,
  AUTH_PHONE_REGEX,
  AUTH_PASSWORD_MIN_LENGTH,
  AUTH_PASSWORD_MAX_LENGTH,
  AUTH_PASSWORD_MAX_BYTES,
  AUTH_PASSWORD_REGEX,
} from '../../../common/constants';

import { AccountPurpose } from '../../../common/enums';

import { Match } from '../../../common/decorators/match.decorator';

import { MaxBytes } from '../../../common/decorators/max-bytes.decorator';

export class RegisterDto {
  @Transform(({ value }) =>
    typeof value === 'string'
      ? value.trim()
      : value,
  )
  @IsString({
    message: 'Họ và tên phải là chuỗi ký tự.',
  })
  @IsNotEmpty({
    message: 'Họ và tên không được để trống.',
  })
  @MaxLength(AUTH_FULL_NAME_MAX_LENGTH, {
    message: 'Họ và tên không được vượt quá 100 ký tự.',
  })
  fullName: string;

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

  @Transform(({ value }) =>
    typeof value === 'string'
      ? value.trim()
      : value,
  )
  @IsString({
    message: 'Số điện thoại phải là chuỗi ký tự.',
  })
  @IsNotEmpty({
    message: 'Số điện thoại không được để trống.',
  })
  @Matches(AUTH_PHONE_REGEX, {
    message:
      'Số điện thoại phải gồm 10 chữ số và bắt đầu bằng số 0.',
  })
  phone: string;

  @Transform(({ value }) => {
    if (typeof value === 'string') {
      const trimmedValue = value.trim();

      return trimmedValue === ''
        ? undefined
        : trimmedValue;
    }

    return value;
  })
  @IsOptional()
  @IsString({
    message: 'Số Zalo phải là chuỗi ký tự.',
  })
  @Matches(AUTH_PHONE_REGEX, {
    message:
      'Số Zalo phải gồm 10 chữ số và bắt đầu bằng số 0.',
  })
  zaloPhone?: string | null;

  @IsString({
    message: 'Mật khẩu phải là chuỗi ký tự.',
  })
  @IsNotEmpty({
    message: 'Mật khẩu không được để trống.',
  })
  @MinLength(AUTH_PASSWORD_MIN_LENGTH, {
    message: 'Mật khẩu phải có ít nhất 8 ký tự.',
  })
  @MaxLength(AUTH_PASSWORD_MAX_LENGTH, {
    message: 'Mật khẩu không được vượt quá 32 ký tự.',
  })
  @MaxBytes(AUTH_PASSWORD_MAX_BYTES, {
    message: 'Mật khẩu không được vượt quá 72 byte.',
  })
  @Matches(AUTH_PASSWORD_REGEX, {
    message:
      'Mật khẩu phải bao gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt.',
  })
  password: string;

  @IsString({
    message: 'Mật khẩu xác nhận phải là chuỗi ký tự.',
  })
  @IsNotEmpty({
    message: 'Mật khẩu xác nhận không được để trống.',
  })
  @MaxLength(AUTH_PASSWORD_MAX_LENGTH, {
    message:
      'Mật khẩu xác nhận không được vượt quá 32 ký tự.',
  })
  @MaxBytes(AUTH_PASSWORD_MAX_BYTES, {
    message:
      'Mật khẩu xác nhận không được vượt quá 72 byte.',
  })
  @Match('password', {
    message: 'Mật khẩu xác nhận không trùng khớp.',
  })
  confirmPassword: string;

  @IsNotEmpty({
    message: 'Mục đích sử dụng không được để trống.',
  })
  @IsEnum(AccountPurpose, {
    message: 'Mục đích sử dụng không hợp lệ.',
  })
  purpose: AccountPurpose;
}