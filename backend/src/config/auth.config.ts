import { registerAs } from '@nestjs/config';

import {
  AUTH_JWT_ALGORITHM,
  AUTH_JWT_DEFAULT_EXPIRES_IN,
  AUTH_TOKEN_TYPE,
} from '../common/constants';

export default registerAs('auth', () => ({
  jwtSecret: process.env.JWT_SECRET,

  jwtExpiresIn: Number(
    process.env.JWT_EXPIRES_IN ||
      AUTH_JWT_DEFAULT_EXPIRES_IN,
  ),

  jwtAlgorithm: AUTH_JWT_ALGORITHM,

  tokenType: AUTH_TOKEN_TYPE,
}));