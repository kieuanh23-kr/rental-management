import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { Reflector } from '@nestjs/core';

import { AccountRole } from '../enums';

import {
  ROLES_KEY,
} from '../decorators/roles.decorator';

import {
  AuthenticatedRequest,
} from '../interfaces/authenticated-user.interface';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
  ) {}

  canActivate(
    context: ExecutionContext,
  ): boolean {
    // 1. Đọc danh sách Role được phép truy cập.
    const requiredRoles =
      this.reflector.getAllAndOverride<
        AccountRole[]
      >(
        ROLES_KEY,
        [
          context.getHandler(),
          context.getClass(),
        ],
      );

    // 2. Không khai báo Role cụ thể.
    if (requiredRoles === undefined) {
      return true;
    }

    // 3. Lấy thông tin Request.
    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();

    const user = request.user;

    // 4. Kiểm tra thông tin xác thực.
    if (!user) {
      throw new UnauthorizedException(
        'Yêu cầu xác thực để tiếp tục.',
      );
    }

    // 5. Kiểm tra Role của tài khoản.
    if (!requiredRoles.includes(user.role)) {
      throw new ForbiddenException(
        'Bạn không có quyền thực hiện thao tác này.',
      );
    }

    // 6. Cho phép tiếp tục xử lý Request.
    return true;
  }
}