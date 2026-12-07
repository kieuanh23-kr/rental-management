import { BadRequestException } from '@nestjs/common';

import { createGlobalValidationPipe } from '../../../common/pipes/validation.pipe';

import { AccountPurpose } from '../../../common/enums';

import {
  RegisterDto,
  LoginDto,
  AdminLoginDto,
} from './index';

describe('AUTH DTO Validation', () => {
  const pipe = createGlobalValidationPipe();

  const validRegisterData = {
    fullName: 'Nguyễn Văn A',
    email: 'user@example.com',
    phone: '0912345678',
    zaloPhone: '0987654321',
    password: 'Rental@123',
    confirmPassword: 'Rental@123',
    purpose: AccountPurpose.BOTH,
  };

  const validateRegister = (
    data: Record<string, unknown>,
  ) =>
    pipe.transform(data, {
      type: 'body',
      metatype: RegisterDto,
    });

  const validateLogin = (
    data: Record<string, unknown>,
  ) =>
    pipe.transform(data, {
      type: 'body',
      metatype: LoginDto,
    });

  const validateAdminLogin = (
    data: Record<string, unknown>,
  ) =>
    pipe.transform(data, {
      type: 'body',
      metatype: AdminLoginDto,
    });

  describe('RegisterDto', () => {
    it('DTO-TC-001: accepts valid registration data', async () => {
      const result = await validateRegister(
        validRegisterData,
      );

      expect(result).toBeInstanceOf(RegisterDto);
      expect(result.email).toBe('user@example.com');
    });

    it('DTO-TC-002: normalizes email and full name', async () => {
      const result = await validateRegister({
        ...validRegisterData,
        email: ' USER@EXAMPLE.COM ',
        fullName: ' Nguyễn Văn A ',
      });

      expect(result.email).toBe('user@example.com');
      expect(result.fullName).toBe('Nguyễn Văn A');
    });

    it.each([
      ['DTO-TC-003', 'fullName', undefined],
      ['DTO-TC-004', 'fullName', '   '],
      ['DTO-TC-005', 'fullName', 'A'.repeat(101)],
      ['DTO-TC-006', 'email', 'invalid-email'],
      ['DTO-TC-007', 'phone', '1234567890'],
      ['DTO-TC-008', 'phone', 912345678],
      ['DTO-TC-011', 'zaloPhone', '12345'],
      ['DTO-TC-012', 'password', 'Aa1@'],
      [
        'DTO-TC-013',
        'password',
        'Aa1@' + 'a'.repeat(29),
      ],
      ['DTO-TC-014', 'password', 'password123'],
      [
        'DTO-TC-015',
        'password',
        'Aa1@' + 'ệ'.repeat(24),
      ],
      [
        'DTO-TC-016',
        'confirmPassword',
        'Different@123',
      ],
      ['DTO-TC-017', 'purpose', 'INVALID'],
      ['DTO-TC-018', 'role', 'ADMIN'],
    ])(
      '%s: rejects invalid field %s',
      async (_testId, field, value) => {
        const data = {
          ...validRegisterData,
          [field as string]: value,
        };

        // Đồng bộ mật khẩu xác nhận để kiểm thử
        // riêng điều kiện của password.
        if (field === 'password') {
          data.confirmPassword = value as string;
        }

        await expect(
          validateRegister(data),
        ).rejects.toBeInstanceOf(
          BadRequestException,
        );
      },
    );

    it('DTO-TC-009: accepts missing Zalo phone', async () => {
      const {
        zaloPhone,
        ...data
      } = validRegisterData;

      const result = await validateRegister(data);

      expect(result.zaloPhone).toBeUndefined();
    });

    it('DTO-TC-010: normalizes empty Zalo phone', async () => {
      const result = await validateRegister({
        ...validRegisterData,
        zaloPhone: '',
      });

      expect(result.zaloPhone).toBeUndefined();
    });
  });

  describe('LoginDto', () => {
    it('DTO-TC-019: accepts valid user login', async () => {
      const result = await validateLogin({
        email: ' USER@EXAMPLE.COM ',
        password: 'Rental@123',
      });

      expect(result).toBeInstanceOf(LoginDto);
      expect(result.email).toBe('user@example.com');
    });

    it('DTO-TC-020: rejects missing password', async () => {
      await expect(
        validateLogin({
          email: 'user@example.com',
        }),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('DTO-TC-021: does not enforce registration password policy', async () => {
      const result = await validateLogin({
        email: 'user@example.com',
        password: 'abc',
      });

      expect(result.password).toBe('abc');
    });
  });

  describe('AdminLoginDto', () => {
    it('DTO-TC-022: accepts valid admin login', async () => {
      const result = await validateAdminLogin({
        username: 'admin',
        password: 'Admin@123',
      });

      expect(result).toBeInstanceOf(AdminLoginDto);
      expect(result.username).toBe('admin');
    });

    it('DTO-TC-023: rejects missing username', async () => {
      await expect(
        validateAdminLogin({
          password: 'Admin@123',
        }),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('DTO-TC-024: rejects username exceeding 32 characters', async () => {
      await expect(
        validateAdminLogin({
          username: 'a'.repeat(33),
          password: 'Admin@123',
        }),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('DTO-TC-025: rejects email instead of username', async () => {
      await expect(
        validateAdminLogin({
          email: 'admin@example.com',
          password: 'Admin@123',
        }),
      ).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });
});