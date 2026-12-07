import {
  ArgumentsHost,
  BadRequestException,
  ForbiddenException,
  HttpStatus,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

import { AllExceptionsFilter } from './all-exceptions.filter';
import { BusinessException } from '../exceptions/business.exception';

describe('AllExceptionsFilter', () => {
  let filter: AllExceptionsFilter;
  let host: ArgumentsHost;
  let status: jest.Mock;
  let json: jest.Mock;

  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);

    jest.spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);

    filter = new AllExceptionsFilter();

    json = jest.fn();

    status = jest.fn().mockReturnValue({
      json,
    });

    host = {
      switchToHttp: () => ({
        getRequest: () => ({
          method: 'GET',
        }),
        getResponse: () => ({
          status,
          headersSent: false,
        }),
      }),
    } as unknown as ArgumentsHost;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should handle validation errors', () => {
    filter.catch(
      new BadRequestException([
        'page must not be less than 1',
      ]),
      host,
    );

    expect(status).toHaveBeenCalledWith(400);

    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        statusCode: 400,
        errorCode: 'VALIDATION_ERROR',
        data: null,
        errors: [
          'page must not be less than 1',
        ],
      }),
    );
  });

  it('should handle forbidden errors', () => {
    filter.catch(
      new ForbiddenException(),
      host,
    );

    expect(status).toHaveBeenCalledWith(403);

    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        errorCode: 'FORBIDDEN',
      }),
    );
  });

  it('should handle not found errors', () => {
    filter.catch(
      new NotFoundException(),
      host,
    );

    expect(status).toHaveBeenCalledWith(404);

    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        errorCode: 'NOT_FOUND',
      }),
    );
  });

  it('should handle business exceptions', () => {
    filter.catch(
      new BusinessException(
        'MOD_INVALID_POST_STATUS',
        'Trạng thái bài đăng không hợp lệ.',
        HttpStatus.CONFLICT,
      ),
      host,
    );

    expect(status).toHaveBeenCalledWith(409);

    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        errorCode: 'MOD_INVALID_POST_STATUS',
        message: 'Trạng thái bài đăng không hợp lệ.',
      }),
    );
  });

  it('should hide internal error details', () => {
    const internalMessage =
      'Sensitive database connection details';

    filter.catch(
      new Error(internalMessage),
      host,
    );

    expect(status).toHaveBeenCalledWith(500);

    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        errorCode: 'INTERNAL_SERVER_ERROR',
        errors: [],
      }),
    );

    const response = json.mock.calls[0][0];

    expect(JSON.stringify(response))
      .not.toContain(internalMessage);
  });

  it('should preserve 503 and hide internal details', () => {
    filter.catch(
      new ServiceUnavailableException(
        'Internal service connection details',
      ),
      host,
    );

    expect(status).toHaveBeenCalledWith(503);

    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        errorCode: 'SERVICE_UNAVAILABLE',
        errors: [],
      }),
    );

    expect(JSON.stringify(json.mock.calls[0][0]))
      .not.toContain(
        'Internal service connection details',
      );
  });
});