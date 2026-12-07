import { Controller, Get } from '@nestjs/common';

import { ResponseMessage } from
  '../../common/decorators/response-message.decorator';

import {
  HealthService,
  HealthCheckResult,
} from './health.service';

@Controller('health')
export class HealthController {
  constructor(
    private readonly healthService: HealthService,
  ) {}

  @Get()
  @ResponseMessage('Hệ thống đang hoạt động bình thường.')
  check(): Promise<HealthCheckResult> {
    return this.healthService.check();
  }
}