import {
  HttpException,
  HttpStatus,
} from '@nestjs/common';

export class BusinessException extends HttpException {
  constructor(
    errorCode: string,
    message: string,
    statusCode: HttpStatus = HttpStatus.BAD_REQUEST,
    errors: string[] = [],
  ) {
    super(
      {
        errorCode,
        message,
        errors,
      },
      statusCode,
    );
  }
}