import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';

import {
  AuthenticatedRequest,
  AuthenticatedUser,
} from '../interfaces/authenticated-user.interface';

export function extractCurrentUser(
  data: keyof AuthenticatedUser | undefined,
  context: ExecutionContext,
): AuthenticatedUser | AuthenticatedUser[keyof AuthenticatedUser] {
  const request = context
    .switchToHttp()
    .getRequest<AuthenticatedRequest>();

  const user = request.user;

  if (!user) {
    throw new UnauthorizedException(
      'Yêu cầu xác thực để tiếp tục.',
    );
  }

  return data === undefined
    ? user
    : user[data];
}

export const CurrentUser =
  createParamDecorator(extractCurrentUser);