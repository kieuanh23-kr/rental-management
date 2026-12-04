
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Check,
  Index,
  Unique,
} from 'typeorm';

import { Post } from './post.entity';
import { ModerationSubmissionType } from '../common/enums';

@Entity('moderation_submissions')
@Index('idx_moderation_submissions_post_id', ['postId'])
@Index('uq_moderation_submissions_pending', ['postId'], {
  unique: true,
  where: `"reviewed_at" IS NULL`,
})
@Unique(
  'uq_moderation_submissions_post_id_id',
  ['postId', 'id'],
)
@Check(
  'chk_moderation_submissions_type',
  `"submission_type" IN (
    'NEW',
    'EDITED',
    'REJECTED_REVIEW',
    'RESTRICTED_REVIEW'
  )`,
)
@Check(
  'chk_moderation_submissions_version',
  `"submitted_content_version" >= 1`,
)
@Check(
  'chk_moderation_submissions_reviewed_at',
  `"reviewed_at" IS NULL OR
   "reviewed_at" >= "submitted_at"`,
)
export class ModerationSubmission {
  @PrimaryGeneratedColumn('identity', {
    type: 'bigint',
    generatedIdentity: 'ALWAYS',
  })
  id: string;

  @Column({
    name: 'post_id',
    type: 'bigint',
  })
  postId: string;

  @ManyToOne(() => Post, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'post_id',
    referencedColumnName: 'id',
  })
  post: Post;

  @Column({
    name: 'submission_type',
    type: 'varchar',
    length: 25,
  })
  submissionType: ModerationSubmissionType;

  @Column({
    name: 'submitted_content_version',
    type: 'bigint',
  })
  submittedContentVersion: string;

  @CreateDateColumn({
    name: 'submitted_at',
    type: 'timestamptz',
    default: () => 'NOW()',
  })
  submittedAt: Date;

  @Column({
    name: 'reviewed_at',
    type: 'timestamptz',
    nullable: true,
  })
  reviewedAt: Date | null;
}
