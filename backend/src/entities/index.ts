import { Account } from './account.entity';
import { AuthSession } from './auth-session.entity';

import { RentalType } from './rental-type.entity';
import { Amenity } from './amenity.entity';
import { Province } from './province.entity';
import { Ward } from './ward.entity';

import { Post } from './post.entity';
import { PostImage } from './post-image.entity';
import { PostAmenity } from './post-amenity.entity';

import { ModerationSubmission } from './moderation-submission.entity';
import { ModerationHistory } from './moderation-history.entity';
import { PostRestriction } from './post-restriction.entity';

export * from './account.entity';
export * from './auth-session.entity';

export * from './rental-type.entity';
export * from './amenity.entity';
export * from './province.entity';
export * from './ward.entity';


export * from './post.entity';
export * from './post-image.entity';
export * from './post-amenity.entity';


export * from './moderation-submission.entity';
export * from './moderation-history.entity';
export * from './post-restriction.entity';

export const ALL_ENTITIES = [
  // Account & Authentication
  Account,
  AuthSession,

  // Master Data
  RentalType,
  Amenity,
  Province,
  Ward,

  // Post Management
  Post,
  PostImage,
  PostAmenity,

  // Moderation
  ModerationSubmission,
  ModerationHistory,
  PostRestriction,
];