export type AccountRole = 'USER' | 'ADMIN';

export type AccountPurpose =
  | 'FIND_RENTAL'
  | 'RENT_OUT'
  | 'BOTH';

export interface AuthSession {
  accessToken: string;
  role: AccountRole;
  displayName?: string;
}

export interface UserLoginRequest {
  email: string;
  password: string;
}

export interface AdminLoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phone: string;
  zaloPhone?: string;
  password: string;
  confirmPassword: string;
  purpose: AccountPurpose;
}

export interface LoginResponse {
  accessToken: string;
}