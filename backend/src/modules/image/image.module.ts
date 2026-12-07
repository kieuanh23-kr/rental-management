import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PostImage } from '../../entities';

import { AuthModule } from '../auth/auth.module';

import { ImageController } from './image.controller';
import { ImageService } from './image.service';

import {
  FileStorageService,
} from './services/file-storage.service';

import {
  OptionalJwtAuthGuard,
} from './guards/optional-jwt-auth.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PostImage,
    ]),
    AuthModule,
  ],
  controllers: [
    ImageController,
  ],
  providers: [
    ImageService,
    FileStorageService,
    OptionalJwtAuthGuard,
  ],
  exports: [
    FileStorageService,
  ],
})
export class ImageModule {}