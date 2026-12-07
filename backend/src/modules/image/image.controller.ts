import {
  Controller,
  Get,
  Param,
  Req,
  Res,
  UseGuards,
  UnauthorizedException,
} from '@nestjs/common';

import type {
  Request,
  Response,
} from 'express';

import { AccountRole } from '../../common/enums';

import {
  ImageService,
  ImageViewer,
} from './image.service';

import {
  OptionalJwtAuthGuard,
} from './guards/optional-jwt-auth.guard';

type ImageRequest = Request & {
  user?: {
    id?: string;
    accountId?: string;
    role: AccountRole;
  };
};

@Controller('images')
export class ImageController {
  constructor(
    private readonly imageService: ImageService,
  ) {}

  // API-COM-004
  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  async getImage(
    @Param('id') imageId: string,
    @Req() request: ImageRequest,
    @Res() response: Response,
  ): Promise<void> {
    let viewer: ImageViewer | undefined;

    if (request.user) {
      const accountId =
        request.user.accountId ??
        request.user.id;

      if (!accountId) {
        throw new UnauthorizedException(
          'Thông tin xác thực không hợp lệ.',
        );
      }

      viewer = {
        accountId,
        role: request.user.role,
      };
    }

    const image =
      await this.imageService.getImage(
        imageId,
        viewer,
      );

    response.setHeader(
      'Content-Type',
      image.contentType,
    );

    response.setHeader(
      'Content-Length',
      image.buffer.length,
    );

    response.setHeader(
      'X-Content-Type-Options',
      'nosniff',
    );

    response.setHeader(
      'Cache-Control',
      'private, no-store',
    );

    response.status(200).send(image.buffer);
  }
}