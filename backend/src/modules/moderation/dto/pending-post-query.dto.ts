import {
  IsOptional,
  IsEnum,
  IsDateString,
  Matches,
} from 'class-validator';

import { ModerationSubmissionType } from '../../../common/enums';

import { ModerationListBaseDto } from './moderation-list-base.dto';

export class PendingPostQueryDto
  extends ModerationListBaseDto
{
  @IsOptional()
  @IsEnum(ModerationSubmissionType)
  submissionType?: ModerationSubmissionType;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  submittedFrom?: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  submittedTo?: string;
}