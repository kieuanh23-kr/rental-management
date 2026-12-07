import {
  Injectable,
  BadRequestException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import * as bcrypt from 'bcrypt';

import {
  AUTH_PASSWORD_MAX_BYTES,
} from '../../../common/constants';

@Injectable()
export class PasswordService {
  private readonly bcryptRounds: number;

  constructor(
    private readonly configService: ConfigService,
  ) {
    this.bcryptRounds =
      this.configService.getOrThrow<number>(
        'app.bcryptRounds',
      );
  }

  /**
   * Băm mật khẩu trước khi lưu vào cơ sở dữ liệu.
   */
  async hash(password: string): Promise<string> {
    if (!this.isValidPasswordInput(password)) {
      throw new BadRequestException(
        'Mật khẩu không hợp lệ hoặc vượt quá 72 byte.',
      );
    }

    return bcrypt.hash(
      password,
      this.bcryptRounds,
    );
  }

  /**
   * Đối chiếu mật khẩu với Password Hash đã lưu.
   */
  async compare(
    password: string,
    passwordHash: string,
  ): Promise<boolean> {
    if (!this.isValidPasswordInput(password)) {
      return false;
    }

    if (
      typeof passwordHash !== 'string' ||
      passwordHash.length === 0
    ) {
      return false;
    }

    return bcrypt.compare(
      password,
      passwordHash,
    );
  }

  /**
   * Kiểm tra giới hạn dữ liệu đầu vào của bcrypt.
   */
  private isValidPasswordInput(
    password: unknown,
  ): password is string {
    return (
      typeof password === 'string' &&
      password.length > 0 &&
      Buffer.byteLength(password, 'utf8') <=
        AUTH_PASSWORD_MAX_BYTES
    );
  }
}