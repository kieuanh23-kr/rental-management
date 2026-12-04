
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Check,
  Index,
} from 'typeorm';

import { Post } from './post.entity';
import { ModerationHistory } from './moderation-history.entity';
import { RestrictionSource } from '../common/enums';

@Entity('post_restrictions')
@Index('idx_post_restrictions_post_id', ['postId'])
@Index('idx_post_restrictions_active', ['postId'], {
  where: `"resolved_at" IS NULL`,
})
@Check(
  'chk_post_restrictions_source',
  `"source" = 'DIRECT' AND "report_id" IS NULL`,
)
@Check(
  'chk_post_restrictions_reason',
  `char_length(btrim("reason")) BETWEEN 1 AND 1000`,
)
@Check(
  'chk_post_restrictions_resolved_at',
  `"resolved_at" IS NULL OR
   "resolved_at" >= "created_at"`,
)
export class PostRestriction {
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
    name: 'history_id',
    type: 'bigint',
    unique: true,
  })
  historyId: string;

  @ManyToOne(() => ModerationHistory, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn([
    {
      name: 'post_id',
      referencedColumnName: 'postId',
    },
    {
      name: 'history_id',
      referencedColumnName: 'id',
    },
  ])
  history: ModerationHistory;

  @Column({
    name: 'report_id',
    type: 'bigint',
    unique: true,
    nullable: true,
  })
  reportId: string | null;

  @Column({
    type: 'varchar',
    length: 10,
  })
  source: RestrictionSource;

  @Column({
    type: 'text',
  })
  reason: string;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
    default: () => 'NOW()',
  })
  createdAt: Date;

  @Column({
    name: 'resolved_at',
    type: 'timestamptz',
    nullable: true,
  })
  resolvedAt: Date | null;
}
