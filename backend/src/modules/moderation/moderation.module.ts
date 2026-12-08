import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module';

import {
  Account,
  Post,
  PostImage,
  PostAmenity,
  RentalType,
  Amenity,
  Province,
  Ward,
  ModerationSubmission,
  ModerationHistory,
  PostRestriction,
} from '../../entities';

import { ModerationController } from './moderation.controller';
import { ModerationService } from './moderation.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Account,
      Post,
      PostImage,
      PostAmenity,
      RentalType,
      Amenity,
      Province,
      Ward,
      ModerationSubmission,
      ModerationHistory,
      PostRestriction,
    ]),

    AuthModule,
  ],

  controllers: [
    ModerationController,
  ],

  providers: [
    ModerationService,
  ],

  exports: [
    ModerationService,
  ],
})
export class ModerationModule {}