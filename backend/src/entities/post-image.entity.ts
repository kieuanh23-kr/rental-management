
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Check,
  Index,
  Unique,
} from 'typeorm';

import { Post } from './post.entity';

@Entity('post_images')
@Index('idx_post_images_post_id', ['postId'])
@Index('uq_post_images_cover', ['postId'], {
  unique: true,
  where: `"is_cover" = TRUE`,
})
@Unique(
  'uq_post_images_display_order',
  ['postId', 'displayOrder'],
)
@Check(
  'chk_post_images_display_order',
  `"display_order" BETWEEN 1 AND 10`,
)
export class PostImage {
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
    name: 'file_path',
    type: 'varchar',
    length: 500,
    unique: true,
  })
  filePath: string;

  @Column({
    name: 'is_cover',
    type: 'boolean',
    default: false,
  })
  isCover: boolean;

  @Column({
    name: 'display_order',
    type: 'integer',
  })
  displayOrder: number;
}
