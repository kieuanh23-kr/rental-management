import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

export interface HealthCheckResult {
  status: 'UP';
  services: {
    backend: 'UP';
    database: 'UP';
  };
}

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async check(): Promise<HealthCheckResult> {
    try {
      if (!this.dataSource.isInitialized) {
        throw new Error('DataSource is not initialized.');
      }

      await this.dataSource.query('SELECT 1');
    } catch {
      this.logger.warn('Database health check failed.');

      throw new ServiceUnavailableException(
        'Cơ sở dữ liệu tạm thời không khả dụng.',
      );
    }

    return {
      status: 'UP',
      services: {
        backend: 'UP',
        database: 'UP',
      },
    };
  }
}