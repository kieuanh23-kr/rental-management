import { AccountRole } from '../../../common/enums';

export interface JwtPayload {
  sub: string;
  sid: string;
  role: AccountRole;

  iat?: number;
  exp?: number;
}