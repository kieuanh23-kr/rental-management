
import {
  Entity,
  PrimaryColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';

import { Post } from './post.entity';
import { Amenity } from './amenity.entity';

@Entity('post_amenities')
@Index('idx_post_amenities_amenity_id', ['amenityId'])
export class PostAmenity {
  @PrimaryColumn({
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

  @PrimaryColumn({
    name: 'amenity_id',
    type: 'bigint',
  })
  amenityId: string;

  @ManyToOne(() => Amenity, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'amenity_id',
    referencedColumnName: 'id',
  })
  amenity: Amenity;
}
