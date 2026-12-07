import {
  Injectable,
  CanActivate,
  ExecutionContext,
} from '@nestjs/common';

import {
  JwtAuthGuard,
} from '../../../common/guards/jwt-auth.guard';

@Injectable()
export class OptionalJwtAuthGuard
  implements CanActivate
{
  constructor(
    private readonly jwtAuthGuard: JwtAuthGuard,
  ) {}

  canActivate(context: ExecutionContext) {
    const request =
      context.switchToHttp().getRequest();

    // Guest: không gửi Authorization Header
    if (
      request.headers.authorization === undefined
    ) {
      return true;
    }

    // Có token: sử dụng toàn bộ logic xác thực cũ
    return this.jwtAuthGuard.canActivate(context);
  }
}