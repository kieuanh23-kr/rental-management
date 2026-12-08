import {
  IsOptional,
  IsEnum,
  IsDateString,
  Matches,
} from 'class-validator';

import { ModerationStatus } from '../../../common/enums';

import { ModerationListBaseDto } from './moderation-list-base.dto';

export enum DeletedScope {
  NOT_DELETED = 'NOT_DELETED',
  DELETED = 'DELETED',
  ALL = 'ALL',
}

export class AdminPostQueryDto
  extends ModerationListBaseDto
{
  @IsOptional()
  @IsEnum(ModerationStatus)
  moderationStatus?: ModerationStatus;

  @IsOptional()
  @IsEnum(DeletedScope)
  deletedScope: DeletedScope =
    DeletedScope.NOT_DELETED;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  createdFrom?: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  createdTo?: string;
}