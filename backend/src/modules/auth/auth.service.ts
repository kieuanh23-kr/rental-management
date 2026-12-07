import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import {
  Repository,
  QueryFailedError,
} from 'typeorm';

import { Account } from '../../entities';

import {
  AccountRole,
  AccountStatus,
} from '../../common/enums';

import { RegisterDto } from './dto/register.dto';

import {
  RegisterResponse,
  LoginResponse,
  AuthAccountResponse,
} from './interfaces/auth-response.interface';

import {
  PasswordService,
} from './services/password.service';

import { ConfigService } from '@nestjs/config';

import { JwtService } from '@nestjs/jwt';

import {
  AUTH_JWT_ALGORITHM,
  AUTH_TOKEN_TYPE,
} from '../../common/constants';

import { LoginDto } from './dto/login.dto';

import { AdminLoginDto } from './dto/admin-login.dto';

import {
  JwtPayload,
} from './interfaces/jwt-payload.interface';

import {
  AuthSessionService,
} from './services/auth-session.service';

import {
  AuthenticatedUser,
} from '../../common/interfaces/authenticated-user.interface';

@Injectable()
export class AuthService {
  private readonly logger =
  new Logger(AuthService.name);

  constructor(
    @InjectRepository(Account)
    private readonly accountRepository:
      Repository<Account>,

    private readonly passwordService:
      PasswordService,

    private readonly authSessionService:
      AuthSessionService,

    private readonly jwtService:
      JwtService,

    private readonly configService:
      ConfigService,
  ) {}

  /**
   * Đăng ký tài khoản User.
   */
  async register(
    dto: RegisterDto,
  ): Promise<RegisterResponse> {
    const email =
      dto.email.trim().toLowerCase();

    const phone = dto.phone.trim();

    const fullName = dto.fullName.trim();

    const zaloPhone =
      dto.zaloPhone?.trim() || null;

    // 1. Kiểm tra trùng Email.
    const existingEmail =
      await this.accountRepository
        .createQueryBuilder('account')
        .where(
          'LOWER(account.email) = :email',
          { email },
        )
        .getOne();

    if (existingEmail) {
      throw new ConflictException(
        'Email đã được sử dụng.',
      );
    }

    // 2. Kiểm tra trùng số điện thoại.
    const existingPhone =
      await this.accountRepository.findOneBy({
        phone,
      });

    if (existingPhone) {
      throw new ConflictException(
        'Số điện thoại đã được sử dụng.',
      );
    }

    // 3. Băm mật khẩu.
    const passwordHash =
      await this.passwordService.hash(
        dto.password,
      );

    // 4. Khởi tạo tài khoản User.
    const account =
      this.accountRepository.create({
        email,
        username: null,
        passwordHash,
        fullName,
        phone,
        zaloPhone,
        purpose: dto.purpose,
        role: AccountRole.USER,
        status: AccountStatus.ACTIVE,
        isEmailVerified: false,
        lockReason: null,
      });

    // 5. Lưu tài khoản vào Database.
    let savedAccount: Account;

    try {
      savedAccount =
        await this.accountRepository.save(
          account,
        );
    } catch (error) {
      this.handleRegistrationError(error);
    }

    // 6. Trả về dữ liệu an toàn.
    return {
      id: savedAccount.id,
      role: savedAccount.role,
      status: savedAccount.status,
      isEmailVerified:
        savedAccount.isEmailVerified === true,
    };
  }

  /**
 * Đăng nhập tài khoản User.
 */
async login(
  dto: LoginDto,
): Promise<LoginResponse> {
  const email =
    dto.email.trim().toLowerCase();

  // 1. Tìm tài khoản User theo Email.
  const account =
    await this.accountRepository
      .createQueryBuilder('account')
      .addSelect('account.passwordHash')
      .where(
        'LOWER(account.email) = :email',
        { email },
      )
      .andWhere(
        'account.role = :role',
        { role: AccountRole.USER },
      )
      .getOne();

  // 2. Kiểm tra tài khoản tồn tại.
  if (!account) {
    throw new UnauthorizedException(
      'Email hoặc mật khẩu không chính xác.',
    );
  }

  // 3. Đối chiếu mật khẩu.
  const isPasswordValid =
    await this.passwordService.compare(
      dto.password,
      account.passwordHash,
    );

  if (!isPasswordValid) {
    throw new UnauthorizedException(
      'Email hoặc mật khẩu không chính xác.',
    );
  }

  // 4. Kiểm tra trạng thái tài khoản.
  if (account.status !== AccountStatus.ACTIVE) {
    throw new ForbiddenException(
      'Tài khoản không được phép đăng nhập.',
    );
  }

  // Trong phạm vi BTL, không kiểm tra
  // điều kiện xác minh Email.

  // 5. Tạo phiên và phát hành JWT.
  return this.createLoginResponse(account);
}

/**
 * Đăng nhập tài khoản Admin.
 */
async adminLogin(
  dto: AdminLoginDto,
): Promise<LoginResponse> {
  const username = dto.username.trim();

  // 1. Tìm tài khoản Admin theo Username.
  const account =
    await this.accountRepository
      .createQueryBuilder('account')
      .addSelect('account.passwordHash')
      .where(
        'account.username = :username',
        { username },
      )
      .andWhere(
        'account.role = :role',
        { role: AccountRole.ADMIN },
      )
      .getOne();

  // 2. Kiểm tra tài khoản tồn tại.
  if (!account) {
    throw new UnauthorizedException(
      'Tên đăng nhập hoặc mật khẩu không chính xác.',
    );
  }

  // 3. Đối chiếu mật khẩu.
  const isPasswordValid =
    await this.passwordService.compare(
      dto.password,
      account.passwordHash,
    );

  if (!isPasswordValid) {
    throw new UnauthorizedException(
      'Tên đăng nhập hoặc mật khẩu không chính xác.',
    );
  }

  // 4. Kiểm tra trạng thái tài khoản.
  if (account.status !== AccountStatus.ACTIVE) {
    throw new ForbiddenException(
      'Tài khoản không được phép đăng nhập.',
    );
  }

  // 5. Tạo phiên xác thực và phát hành JWT.
  return this.createLoginResponse(account);
}

async logout(
  user: AuthenticatedUser,
): Promise<void> {
  // 1. Thu hồi phiên xác thực hiện tại.
  const isRevoked =
    await this.authSessionService.revokeSession(
      user.sessionId,
      user.accountId,
    );

  // 2. Kiểm tra kết quả thu hồi phiên.
  if (!isRevoked) {
    throw new UnauthorizedException(
      'Phiên xác thực không hợp lệ hoặc đã hết hiệu lực.',
    );
  }
}

/**
 * Tạo phiên xác thực và phát hành JWT.
 * Dùng chung cho User và Admin.
 */
private async createLoginResponse(
  account: Account,
): Promise<LoginResponse> {
  // 1. Đọc cấu hình JWT.
  const expiresIn =
    this.configService.getOrThrow<number>(
      'auth.jwtExpiresIn',
    );

  const jwtSecret =
    this.configService.getOrThrow<string>(
      'auth.jwtSecret',
    );

  // 2. Xác định thời điểm phát hành
  // và thời điểm hết hạn.
  const issuedAt =
    Math.floor(Date.now() / 1000);

  const expiresAtSeconds =
    issuedAt + expiresIn;

  const expiresAt = new Date(
    expiresAtSeconds * 1000,
  );

  // 3. Tạo phiên xác thực.
  const session =
    await this.authSessionService.createSession(
      account.id,
      expiresAt,
    );

  // 4. Xây dựng JWT Payload.
  const payload: JwtPayload = {
    sub: account.id,
    sid: session.id,
    role: account.role,
    iat: issuedAt,
    exp: expiresAtSeconds,
  };

  // 5. Phát hành JWT.
  let accessToken: string;

  try {
    accessToken =
      await this.jwtService.signAsync(
        payload,
        {
          secret: jwtSecret,
          algorithm: AUTH_JWT_ALGORITHM,
        },
      );
  } catch (error) {
    // Thu hồi phiên vừa tạo nếu
    // quá trình phát hành JWT thất bại.
    try {
      await this.authSessionService.revokeSession(
        session.id,
        account.id,
      );
    } catch {
      this.logger.error(
        'Không thể thu hồi phiên sau lỗi phát hành JWT.',
      );
    }

    throw error;
  }

  // 6. Trả về dữ liệu phản hồi.
  return {
    accessToken,
    tokenType: AUTH_TOKEN_TYPE,
    expiresIn,
    account: this.mapAuthAccount(account),
  };
}

/**
 * Chuyển Account Entity thành
 * dữ liệu phản hồi an toàn.
 */
private mapAuthAccount(
  account: Account,
): AuthAccountResponse {
  return {
    id: account.id,
    email: account.email,
    username: account.username,
    fullName: account.fullName,
    purpose: account.purpose,
    role: account.role,
    status: account.status,
    isEmailVerified: account.isEmailVerified,
  };
}

  /**
   * Xử lý lỗi phát sinh khi lưu tài khoản.
   */
  private handleRegistrationError(
    error: unknown,
  ): never {
    if (error instanceof QueryFailedError) {
      const driverError =
        error.driverError as {
          code?: string;
          constraint?: string;
        };

      // PostgreSQL unique_violation.
      if (driverError.code === '23505') {
        switch (driverError.constraint) {
          case 'uq_accounts_email_ci':
            throw new ConflictException(
              'Email đã được sử dụng.',
            );

          case 'UQ_41704a57004fc60242d7996bd85':
            throw new ConflictException(
              'Số điện thoại đã được sử dụng.',
            );
        }
      }
    }

    throw error;
  }
}