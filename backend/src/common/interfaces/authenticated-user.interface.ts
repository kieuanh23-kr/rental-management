import { Request } from 'express';
import { AccountRole } from '../enums';

export interface AuthenticatedUser {
  accountId: string;
  sessionId: string;
  role: AccountRole;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}