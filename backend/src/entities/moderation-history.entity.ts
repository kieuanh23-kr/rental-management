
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
import { Account } from './account.entity';
import { ModerationSubmission } from './moderation-submission.entity';

import {
  ModerationAction,
  ModerationStatus,
  VisibilityStatus,
  RestrictionStatus,
  RentalStatus,
} from '../common/enums';

export interface ModerationState {
  moderationStatus: ModerationStatus;
  visibilityStatus: VisibilityStatus;
  restrictionStatus: RestrictionStatus;
  rentalStatus: RentalStatus;
  isDeleted: boolean;
}

@Entity('moderation_histories')
@Index('idx_moderation_histories_post_created', [
  'postId',
  'createdAt',
])
@Index('idx_moderation_histories_submission_id', [
  'submissionId',
])
@Index('idx_moderation_histories_actor_id', ['actorId'])
@Unique(
  'uq_moderation_histories_post_id_id',
  ['postId', 'id'],
)
@Check(
  'chk_moderation_histories_action',
  `"action" IN (
    'SUBMIT',
    'RESUBMIT',
    'APPROVE',
    'REJECT',
    'RESTRICT'
  )`,
)
@Check(
  'chk_moderation_histories_submission',
  `(
    "action" = 'RESTRICT'
    AND "submission_id" IS NULL
  ) OR (
    "action" IN (
      'SUBMIT',
      'RESUBMIT',
      'APPROVE',
      'REJECT'
    )
    AND "submission_id" IS NOT NULL
  )`,
)
@Check(
  'chk_moderation_histories_previous_state',
  `(
    "action" = 'SUBMIT'
    AND "previous_state" IS NULL
  ) OR (
    "action" <> 'SUBMIT'
    AND "previous_state" IS NOT NULL
  )`,
)
@Check(
  'chk_moderation_histories_state_type',
  `(
    "previous_state" IS NULL OR
    jsonb_typeof("previous_state") = 'object'
  ) AND jsonb_typeof("new_state") = 'object'`,
)
@Check(
  'chk_moderation_histories_reason',
  `(
    "action" IN ('REJECT', 'RESTRICT')
    AND "reason" IS NOT NULL
    AND char_length(btrim("reason")) BETWEEN 1 AND 1000
  ) OR (
    "action" NOT IN ('REJECT', 'RESTRICT')
    AND "reason" IS NULL
  )`,
)
@Check(
  'chk_moderation_histories_note',
  `"action" = 'APPROVE' OR "note" IS NULL`,
)
export class ModerationHistory {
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
    name: 'submission_id',
    type: 'bigint',
    nullable: true,
  })
  submissionId: string | null;

  @ManyToOne(() => ModerationSubmission, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn([
    {
      name: 'post_id',
      referencedColumnName: 'postId',
    },
    {
      name: 'submission_id',
      referencedColumnName: 'id',
    },
  ])
  submission: ModerationSubmission | null;

  @Column({
    name: 'actor_id',
    type: 'bigint',
  })
  actorId: string;

  @ManyToOne(() => Account, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'actor_id',
    referencedColumnName: 'id',
  })
  actor: Account;

  @Column({
    type: 'varchar',
    length: 15,
  })
  action: ModerationAction;

  @Column({
    name: 'previous_state',
    type: 'jsonb',
    nullable: true,
  })
  previousState: ModerationState | null;

  @Column({
    name: 'new_state',
    type: 'jsonb',
  })
  newState: ModerationState;

  @Column({
    type: 'text',
    nullable: true,
  })
  reason: string | null;

  @Column({
    type: 'varchar',
    length: 1000,
    nullable: true,
  })
  note: string | null;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
    default: () => 'NOW()',
  })
  createdAt: Date;
}
