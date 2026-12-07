import {
  AccountRole,
  AccountStatus,
  AccountPurpose,
} from '../../../common/enums';

export interface RegisterResponse {
  id: string;
  role: AccountRole;
  status: AccountStatus;
  isEmailVerified: boolean;
}

export interface AuthAccountResponse {
  id: string;
  email: string | null;
  username: string | null;
  fullName: string | null;
  purpose: AccountPurpose | null;
  role: AccountRole;
  status: AccountStatus;
  isEmailVerified: boolean | null;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  account: AuthAccountResponse;
}