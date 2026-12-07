// Account field constraints
export const AUTH_FULL_NAME_MAX_LENGTH = 100;
export const AUTH_EMAIL_MAX_LENGTH = 254;
export const AUTH_USERNAME_MAX_LENGTH = 32;

// Phone number constraints
export const AUTH_PHONE_LENGTH = 10;
export const AUTH_PHONE_REGEX = /^0[0-9]{9}$/;

// Password constraints
export const AUTH_PASSWORD_MIN_LENGTH = 8;
export const AUTH_PASSWORD_MAX_LENGTH = 32;
export const AUTH_PASSWORD_MAX_BYTES = 72;

export const AUTH_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9\s]).+$/;

// JWT configuration
export const AUTH_JWT_ALGORITHM = 'HS256' as const;

export const AUTH_JWT_DEFAULT_EXPIRES_IN = 86400;
export const AUTH_JWT_MIN_EXPIRES_IN = 60;
export const AUTH_JWT_MAX_EXPIRES_IN = 86400;

export const AUTH_JWT_SECRET_MIN_LENGTH = 64;

// Authorization
export const AUTH_TOKEN_TYPE = 'Bearer' as const;