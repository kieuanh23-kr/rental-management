import { ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { HealthService } from './health.service';

describe('HealthService', () => {
  let service: HealthService;

  let mockDataSource: {
    isInitialized: boolean;
    query: jest.Mock;
  };

  beforeEach(() => {
    mockDataSource = {
      isInitialized: true,
      query: jest.fn(),
    };

    service = new HealthService(
      mockDataSource as unknown as DataSource,
    );
  });

  it('should return UP when database is available', async () => {
    mockDataSource.query.mockResolvedValue([
      { '?column?': 1 },
    ]);

    const result = await service.check();

    expect(result).toEqual({
      status: 'UP',
      services: {
        backend: 'UP',
        database: 'UP',
      },
    });

    expect(mockDataSource.query)
      .toHaveBeenCalledWith('SELECT 1');
  });

  it('should throw 503 when database query fails', async () => {
    mockDataSource.query.mockRejectedValue(
      new Error('Connection failed'),
    );

    await expect(service.check())
      .rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('should throw 503 when DataSource is not initialized', async () => {
    mockDataSource.isInitialized = false;

    await expect(service.check())
      .rejects.toBeInstanceOf(ServiceUnavailableException);

    expect(mockDataSource.query)
      .not.toHaveBeenCalled();
  });
});