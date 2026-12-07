import { Transform } from 'class-transformer';

import {
  ArrayUnique,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';

import {
  IsPositiveBigInt,
} from '../../../common/decorators/is-positive-bigint.decorator';

// ======================================================
// 1. Các hàm chuẩn hóa dữ liệu
// ======================================================

function trimString(value: unknown): unknown {
  return typeof value === 'string'
    ? value.trim()
    : value;
}

function normalizeOptionalValue(
  value: unknown,
): unknown {
  const normalized = trimString(value);

  return normalized === ''
    ? null
    : normalized;
}

export function parseJsonArray(
  value: unknown,
): unknown {
  if (typeof value !== 'string') {
    return value;
  }

  try {
    return JSON.parse(value);
  } catch {
    // Giữ nguyên để IsArray phát hiện lỗi
    return value;
  }
}

export function parseIntegerValue(
  value: unknown,
): unknown {
  if (
    typeof value === 'string' &&
    /^(0|[1-9][0-9]*)$/.test(value)
  ) {
    return Number(value);
  }

  return value;
}

// ======================================================
// 2. Các biểu thức kiểm tra dữ liệu số
// ======================================================

// Diện tích từ 1 đến 10.000 m²,
// tối đa hai chữ số thập phân
const AREA_PATTERN =
  /^(?:[1-9][0-9]{0,3}(?:\.[0-9]{1,2})?|10000(?:\.0{1,2})?)$/;

// Giá thuê từ 1 đến 1 tỷ VNĐ
const RENT_PRICE_PATTERN =
  /^(?:[1-9][0-9]{0,8}|1000000000)$/;

// Tiền đặt cọc từ 0 đến 1 tỷ VNĐ
const DEPOSIT_PATTERN =
  /^(?:0|[1-9][0-9]{0,8}|1000000000)$/;

// Giá trị số không âm
const NON_NEGATIVE_DECIMAL_PATTERN =
  /^(?:0|[1-9][0-9]*)(?:\.[0-9]+)?$/;

const PHONE_PATTERN = /^0[0-9]{9}$/;

// ======================================================
// 3. DTO nội dung bài đăng
// ======================================================

export class PostContentDto {
  // ----------------------------------------------------
  // Thông tin chung
  // ----------------------------------------------------

  @Transform(({ value }) => trimString(value))
  @IsString({
    message: 'Tiêu đề phải là chuỗi ký tự.',
  })
  @IsNotEmpty({
    message: 'Tiêu đề không được để trống.',
  })
  @Length(10, 150, {
    message: 'Tiêu đề phải từ 10 đến 150 ký tự.',
  })
  title!: string;

  @IsPositiveBigInt({
    message: 'Loại hình nhà trọ không hợp lệ.',
  })
  rentalTypeId!: string;

  @Transform(({ value }) => trimString(value))
  @IsString({
    message: 'Mô tả phải là chuỗi ký tự.',
  })
  @IsNotEmpty({
    message: 'Mô tả không được để trống.',
  })
  @Length(30, 5000, {
    message: 'Mô tả phải từ 30 đến 5.000 ký tự.',
  })
  description!: string;

  // ----------------------------------------------------
  // Địa chỉ
  // ----------------------------------------------------

  @IsPositiveBigInt({
    message: 'Tỉnh/thành phố không hợp lệ.',
  })
  provinceId!: string;

  @IsPositiveBigInt({
    message: 'Xã/phường không hợp lệ.',
  })
  wardId!: string;

  @Transform(({ value }) => trimString(value))
  @IsString()
  @IsNotEmpty({
    message: 'Địa chỉ chi tiết không được để trống.',
  })
  @Length(1, 255, {
    message: 'Địa chỉ chi tiết không được vượt quá 255 ký tự.',
  })
  addressDetail!: string;

  // ----------------------------------------------------
  // Đặc điểm và tiện ích
  // ----------------------------------------------------

  @Transform(({ value }) => trimString(value))
  @IsString()
  @Matches(AREA_PATTERN, {
    message:
      'Diện tích phải từ 1 đến 10.000 m² và có tối đa 2 chữ số thập phân.',
  })
  area!: string;

  @Transform(({ value }) => parseJsonArray(value))
  @IsArray({
    message: 'Danh sách tiện ích phải là một mảng.',
  })
  @ArrayUnique({
    message: 'Danh sách tiện ích không được trùng lặp.',
  })
  @IsPositiveBigInt({
    each: true,
    message: 'Danh mục tiện ích không hợp lệ.',
  })
  amenityIds: string[] = [];

  // ----------------------------------------------------
  // Giá thuê và chi phí
  // ----------------------------------------------------

  @Transform(({ value }) => trimString(value))
  @IsString()
  @Matches(RENT_PRICE_PATTERN, {
    message: 'Giá thuê phải từ 1 đến 1 tỷ VNĐ.',
  })
  rentPrice!: string;

  @Transform(({ value }) =>
    normalizeOptionalValue(value),
  )
  @IsOptional()
  @IsString()
  @Matches(DEPOSIT_PATTERN, {
    message: 'Tiền đặt cọc phải từ 0 đến 1 tỷ VNĐ.',
  })
  deposit?: string | null;

  @Transform(({ value }) =>
    normalizeOptionalValue(value),
  )
  @IsOptional()
  @IsString()
  @Matches(NON_NEGATIVE_DECIMAL_PATTERN, {
    message: 'Giá điện phải là số không âm.',
  })
  electricityPrice?: string | null;

  @Transform(({ value }) =>
    normalizeOptionalValue(value),
  )
  @IsOptional()
  @IsString()
  @Matches(NON_NEGATIVE_DECIMAL_PATTERN, {
    message: 'Giá nước phải là số không âm.',
  })
  waterPrice?: string | null;

  @Transform(({ value }) =>
    normalizeOptionalValue(value),
  )
  @IsOptional()
  @IsString()
  @MaxLength(500, {
    message:
      'Chi phí khác không được vượt quá 500 ký tự.',
  })
  otherCosts?: string | null;

  // ----------------------------------------------------
  // Thông tin liên hệ
  // ----------------------------------------------------

  @Transform(({ value }) =>
    normalizeOptionalValue(value),
  )
  @IsOptional()
  @IsString()
  @MaxLength(100, {
    message:
      'Tên người liên hệ không được vượt quá 100 ký tự.',
  })
  contactName?: string | null;

  @Transform(({ value }) => trimString(value))
  @IsString()
  @Matches(PHONE_PATTERN, {
    message:
      'Số điện thoại liên hệ phải gồm 10 chữ số và bắt đầu bằng số 0.',
  })
  contactPhone!: string;

  @Transform(({ value }) =>
    normalizeOptionalValue(value),
  )
  @IsOptional()
  @IsString()
  @Matches(PHONE_PATTERN, {
    message:
      'Số Zalo phải gồm 10 chữ số và bắt đầu bằng số 0.',
  })
  zaloPhone?: string | null;
}