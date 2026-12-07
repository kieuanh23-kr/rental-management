import {
  Injectable,
  BadRequestException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import {
  Repository,
  IsNull,
  MoreThan,
} from 'typeorm';

import { AuthSession } from '../../../entities';

import { AccountStatus } from '../../../common/enums';

@Injectable()
export class AuthSessionService {
  constructor(
    @InjectRepository(AuthSession)
    private readonly authSessionRepository:
      Repository<AuthSession>,
  ) {}

  /**
   * Tạo phiên xác thực mới.
   */
  async createSession(
    accountId: string,
    expiresAt: Date,
  ): Promise<AuthSession> {
    if (
      !(expiresAt instanceof Date) ||
      !Number.isFinite(expiresAt.getTime()) ||
      expiresAt.getTime() <= Date.now()
    ) {
      throw new BadRequestException(
        'Thời hạn phiên xác thực không hợp lệ.',
      );
    }

    const session =
      this.authSessionRepository.create({
        accountId,
        expiresAt,
        revokedAt: null,
      });

    return this.authSessionRepository.save(
      session,
    );
  }

  /**
   * Tìm phiên xác thực còn hiệu lực
   * và thuộc đúng tài khoản.
   */
  async findActiveSession(
    sessionId: string,
    accountId: string,
  ): Promise<AuthSession | null> {
    return this.authSessionRepository.findOne({
      where: {
        id: sessionId,
        accountId,
        revokedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
        account: {
          status: AccountStatus.ACTIVE,
        },
      },
      relations: {
        account: true,
      },
    });
  }

  /**
   * Thu hồi một phiên xác thực cụ thể.
   */
  async revokeSession(
    sessionId: string,
    accountId: string,
  ): Promise<boolean> {
    const result =
      await this.authSessionRepository.update(
        {
          id: sessionId,
          accountId,
          revokedAt: IsNull(),
        },
        {
          revokedAt: new Date(),
        },
      );

    return (result.affected ?? 0) > 0;
  }

  /**
   * Thu hồi toàn bộ phiên chưa bị thu hồi
   * của một tài khoản.
   */
  async revokeAllSessions(
    accountId: string,
  ): Promise<number> {
    const result =
      await this.authSessionRepository.update(
        {
          accountId,
          revokedAt: IsNull(),
        },
        {
          revokedAt: new Date(),
        },
      );

    return result.affected ?? 0;
  }
}