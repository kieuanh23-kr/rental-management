import { registerAs } from '@nestjs/config';
import { API_PREFIX } from '../common/constants/app.constants';

export default registerAs('app', () => ({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4070),
  frontendUrl:
    process.env.FRONTEND_URL || 'http://localhost:3070',
  apiPrefix: API_PREFIX,
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS || 12),
}));