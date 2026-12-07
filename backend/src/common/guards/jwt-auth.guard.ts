import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Account } from '../../entities/account.entity';

import {
  AccountRole,
  AccountStatus,
} from '../enums';

import {
  AUTH_JWT_ALGORITHM,
  AUTH_TOKEN_TYPE,
} from '../constants';

import {
  AuthenticatedRequest,
} from '../interfaces/authenticated-user.interface';

import {
  JwtPayload,
} from '../../modules/auth/interfaces/jwt-payload.interface';

import {
  AuthSessionService,
} from '../../modules/auth/services/auth-session.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly jwtSecret: string;

  constructor(
    private readonly jwtService: JwtService,

    private readonly configService: ConfigService,

    private readonly authSessionService: AuthSessionService,

    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
  ) {
    this.jwtSecret =
      this.configService.getOrThrow<string>(
        'auth.jwtSecret',
      );
  }

  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();

    // 1. Trích xuất Access Token.
    const token = this.extractTokenFromHeader(
      request,
    );

    // 2. Xác minh JWT.
    const payload = await this.verifyToken(token);

    // 3. Kiểm tra cấu trúc JWT Payload.
    if (!this.isValidPayload(payload)) {
      throw new UnauthorizedException(
        'Thông tin xác thực không hợp lệ.',
      );
    }

    // 4. Kiểm tra phiên xác thực.
    const session =
      await this.authSessionService.findActiveSession(
        payload.sid,
        payload.sub,
      );

    if (!session) {
      throw new UnauthorizedException(
        'Phiên xác thực không hợp lệ hoặc đã hết hiệu lực.',
      );
    }

    // 5. Truy xuất tài khoản tương ứng.
    const account =
      await this.accountRepository.findOne({
        where: {
          id: payload.sub,
        },
        select: {
          id: true,
          role: true,
          status: true,
        },
      });

    if (!account) {
      throw new UnauthorizedException(
        'Tài khoản xác thực không hợp lệ.',
      );
    }

    // 6. Kiểm tra trạng thái tài khoản.
    if (account.status !== AccountStatus.ACTIVE) {
      throw new UnauthorizedException(
        'Tài khoản không được phép truy cập.',
      );
    }

    // 7. Kiểm tra tính nhất quán của vai trò.
    if (account.role !== payload.role) {
      throw new UnauthorizedException(
        'Thông tin xác thực không hợp lệ.',
      );
    }

    // 8. Gắn thông tin xác thực vào Request.
    request.user = {
      accountId: account.id,
      sessionId: session.id,
      role: account.role,
    };

    // 9. Cho phép tiếp tục xử lý Request.
    return true;
  }

  /**
   * Trích xuất JWT từ Authorization Header.
   */
  private extractTokenFromHeader(
    request: AuthenticatedRequest,
  ): string {
    const authorization =
      request.headers.authorization;

    if (typeof authorization !== 'string') {
      throw new UnauthorizedException(
        'Yêu cầu xác thực để tiếp tục.',
      );
    }

    const parts = authorization
      .trim()
      .split(/\s+/);

    if (
      parts.length !== 2 ||
      parts[0].toLowerCase() !==
        AUTH_TOKEN_TYPE.toLowerCase() ||
      !parts[1]
    ) {
      throw new UnauthorizedException(
        'Thông tin xác thực không hợp lệ.',
      );
    }

    return parts[1];
  }

  /**
   * Xác minh chữ ký và thời hạn JWT.
   */
  private async verifyToken(
    token: string,
  ): Promise<unknown> {
    try {
      return await this.jwtService.verifyAsync(
        token,
        {
          secret: this.jwtSecret,
          algorithms: [AUTH_JWT_ALGORITHM],
          ignoreExpiration: false,
        },
      );
    } catch {
      throw new UnauthorizedException(
        'Access Token không hợp lệ hoặc đã hết hạn.',
      );
    }
  }

  /**
   * Kiểm tra cấu trúc JWT Payload.
   */
  private isValidPayload(
    payload: unknown,
  ): payload is JwtPayload {
    if (
      typeof payload !== 'object' ||
      payload === null ||
      Array.isArray(payload)
    ) {
      return false;
    }

    const data =
      payload as Record<string, unknown>;

    const now = Math.floor(Date.now() / 1000);

    return (
      this.isValidBigIntId(data.sub) &&
      this.isValidBigIntId(data.sid) &&
      (
        data.role === AccountRole.USER ||
        data.role === AccountRole.ADMIN
      ) &&
      typeof data.iat === 'number' &&
      Number.isSafeInteger(data.iat) &&
      data.iat > 0 &&
      data.iat <= now &&
      typeof data.exp === 'number' &&
      Number.isSafeInteger(data.exp) &&
      data.exp > data.iat &&
      data.exp > now
    );
  }

  /**
   * Kiểm tra ID tương thích với PostgreSQL BIGINT.
   */
  private isValidBigIntId(
    value: unknown,
  ): value is string {
    if (
      typeof value !== 'string' ||
      !/^[1-9][0-9]{0,18}$/.test(value)
    ) {
      return false;
    }

    return (
      BigInt(value) <=
      BigInt('9223372036854775807')
    );
  }
}