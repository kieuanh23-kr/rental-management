import {
  Controller,
  Get,
  Param,
  Query,
} from '@nestjs/common';

import { CatalogService } from './catalog.service';
import { CatalogQueryDto } from './dto/catalog-query.dto';

@Controller('catalogs')
export class CatalogController {
  constructor(
    private readonly catalogService: CatalogService,
  ) {}

  // API-COM-001
  @Get()
  getCatalogs(
    @Query() query: CatalogQueryDto,
  ) {
    return this.catalogService.getCatalogs(
      query.group,
    );
  }

  // API-COM-002
  @Get('provinces')
  getProvinces() {
    return this.catalogService.getProvinces();
  }

  // API-COM-003
  @Get('provinces/:id/wards')
  getWardsByProvinceId(
    @Param('id') provinceId: string,
  ) {
    return this.catalogService
      .getWardsByProvinceId(provinceId);
  }
}