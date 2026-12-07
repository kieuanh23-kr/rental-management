import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  Account,
  RentalType,
  Amenity,
  Province,
  Ward,
  Post,
  PostImage,
  PostAmenity,
  ModerationSubmission,
  ModerationHistory,
  PostRestriction,
} from '../../entities';

import { AuthModule } from '../auth/auth.module';
import { ImageModule } from '../image/image.module';

import { PostController } from './post.controller';
import { PostService } from './post.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Account,
      RentalType,
      Amenity,
      Province,
      Ward,
      Post,
      PostImage,
      PostAmenity,
      ModerationSubmission,
      ModerationHistory,
      PostRestriction,
    ]),
    AuthModule,
    ImageModule,
  ],
  controllers: [PostController],
  providers: [PostService],
  exports: [PostService],
})
export class PostModule {}