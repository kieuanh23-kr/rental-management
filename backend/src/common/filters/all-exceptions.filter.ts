import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

import {
  ERROR_CODES,
  ERROR_MESSAGES,
} from '../constants';
import { BusinessException } from '../exceptions/business.exception';
import { ErrorResponse } from '../interfaces/error-response.interface';

type ErrorDefinition = {
  errorCode: string;
  message: string;
};

const HTTP_ERROR_MAP: Record<number, ErrorDefinition> = {
  [HttpStatus.BAD_REQUEST]: {
    errorCode: ERROR_CODES.BAD_REQUEST,
    message: ERROR_MESSAGES.BAD_REQUEST,
  },
  [HttpStatus.UNAUTHORIZED]: {
    errorCode: ERROR_CODES.UNAUTHORIZED,
    message: ERROR_MESSAGES.UNAUTHORIZED,
  },
  [HttpStatus.FORBIDDEN]: {
    errorCode: ERROR_CODES.FORBIDDEN,
    message: ERROR_MESSAGES.FORBIDDEN,
  },
  [HttpStatus.NOT_FOUND]: {
    errorCode: ERROR_CODES.NOT_FOUND,
    message: ERROR_MESSAGES.NOT_FOUND,
  },
  [HttpStatus.CONFLICT]: {
    errorCode: ERROR_CODES.CONFLICT,
    message: ERROR_MESSAGES.CONFLICT,
  },
  [HttpStatus.PAYLOAD_TOO_LARGE]: {
    errorCode: ERROR_CODES.PAYLOAD_TOO_LARGE,
    message: ERROR_MESSAGES.PAYLOAD_TOO_LARGE,
  },
  [HttpStatus.UNSUPPORTED_MEDIA_TYPE]: {
    errorCode: ERROR_CODES.UNSUPPORTED_MEDIA_TYPE,
    message: ERROR_MESSAGES.UNSUPPORTED_MEDIA_TYPE,
  },
  [HttpStatus.TOO_MANY_REQUESTS]: {
    errorCode: ERROR_CODES.TOO_MANY_REQUESTS,
    message: ERROR_MESSAGES.TOO_MANY_REQUESTS,
  },
  [HttpStatus.INTERNAL_SERVER_ERROR]: {
    errorCode: ERROR_CODES.INTERNAL_SERVER_ERROR,
    message: ERROR_MESSAGES.INTERNAL_SERVER_ERROR,
  },
  [HttpStatus.SERVICE_UNAVAILABLE]: {
    errorCode: ERROR_CODES.SERVICE_UNAVAILABLE,
    message: ERROR_MESSAGES.SERVICE_UNAVAILABLE,
  },
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(
    AllExceptionsFilter.name,
  );

  catch(
    exception: unknown,
    host: ArgumentsHost,
  ): void {
    const context = host.switchToHttp();

    const request = context.getRequest<Request>();
    const response = context.getResponse<Response>();

    const statusCode =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const defaultError =
      HTTP_ERROR_MAP[statusCode] ??
      (statusCode >= 500
        ? HTTP_ERROR_MAP[HttpStatus.INTERNAL_SERVER_ERROR]
        : {
            errorCode: ERROR_CODES.HTTP_ERROR,
            message: ERROR_MESSAGES.HTTP_ERROR,
          });

    let errorCode = defaultError.errorCode;
    let message = defaultError.message;
    let errors: string[] = [];

    if (
      exception instanceof HttpException &&
      statusCode < 500
    ) {
      const exceptionResponse = exception.getResponse();

      if (
        typeof exceptionResponse === 'object' &&
        exceptionResponse !== null
      ) {
        const body = exceptionResponse as {
          errorCode?: unknown;
          message?: unknown;
          errors?: unknown;
        };

        // Validation errors
        if (
          statusCode === HttpStatus.BAD_REQUEST &&
          Array.isArray(body.message)
        ) {
          errorCode = ERROR_CODES.VALIDATION_ERROR;
          message = ERROR_MESSAGES.VALIDATION_ERROR;

          errors = body.message.filter(
            (item): item is string =>
              typeof item === 'string',
          );
        }

        // Custom business errors
        if (exception instanceof BusinessException) {
          if (typeof body.errorCode === 'string') {
            errorCode = body.errorCode;
          }

          if (typeof body.message === 'string') {
            message = body.message;
          }

          if (Array.isArray(body.errors)) {
            errors = body.errors.filter(
              (item): item is string =>
                typeof item === 'string',
            );
          }
        }
      }
    }

    const timestamp = new Date().toISOString();

    const logMessage =
      `${timestamp} | ${request.method} | ` +
      `${statusCode} | ${errorCode}`;

    if (statusCode >= 500) {
      const exceptionName =
        exception instanceof Error
          ? exception.constructor.name
          : 'UnknownException';

      this.logger.error(
        `${logMessage} | ${exceptionName}`,
      );
    } else {
      this.logger.warn(logMessage);
    }

    const errorResponse: ErrorResponse = {
      success: false,
      statusCode,
      message,
      data: null,
      timestamp,
      errorCode,
      errors,
    };

    if (!response.headersSent) {
      response.status(statusCode).json(errorResponse);
    } else {
      response.end();
    }
  }
}