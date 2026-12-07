import * as Joi from 'joi';
import {
  AUTH_JWT_DEFAULT_EXPIRES_IN,
  AUTH_JWT_MIN_EXPIRES_IN,
  AUTH_JWT_MAX_EXPIRES_IN,
  AUTH_JWT_SECRET_MIN_LENGTH,
} from '../common/constants';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),

  PORT: Joi.number()
    .integer()
    .min(1)
    .max(65535)
    .default(4070),

  FRONTEND_URL: Joi.string()
    .uri({ scheme: ['http', 'https'] })
    .default('http://localhost:3070'),

  DB_HOST: Joi.string()
    .required(),

  DB_PORT: Joi.number()
    .integer()
    .min(1)
    .max(65535)
    .default(5432),

  DB_NAME: Joi.string()
    .required(),

  DB_USER: Joi.string()
    .required(),

  DB_PASSWORD: Joi.string()
    .required(),

  BCRYPT_ROUNDS: Joi.number()
    .integer()
    .min(10)
    .max(15)
    .default(12),

  ADMIN_USERNAME: Joi.string()
    .optional(),

  ADMIN_PASSWORD: Joi.string()
    .optional(),

  JWT_SECRET: Joi.string()
    .hex()
    .min(AUTH_JWT_SECRET_MIN_LENGTH)
    .required(),

  JWT_EXPIRES_IN: Joi.number()
    .integer()
    .min(AUTH_JWT_MIN_EXPIRES_IN)
    .max(AUTH_JWT_MAX_EXPIRES_IN)
    .default(AUTH_JWT_DEFAULT_EXPIRES_IN),
});