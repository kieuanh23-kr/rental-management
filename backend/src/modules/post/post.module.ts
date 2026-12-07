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
  ],
  controllers: [PostController],
  providers: [PostService],
})
export class PostModule {}