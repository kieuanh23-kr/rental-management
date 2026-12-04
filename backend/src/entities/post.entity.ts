
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Check,
  Index,
} from 'typeorm';

import { Account } from './account.entity';
import { RentalType } from './rental-type.entity';
import { Ward } from './ward.entity';

import {
  ModerationStatus,
  VisibilityStatus,
  RestrictionStatus,
  RentalStatus,
} from '../common/enums';

@Entity('posts')
@Index('idx_posts_owner_id', ['ownerId'])
@Index('idx_posts_rental_type_id', ['rentalTypeId'])
@Index('idx_posts_ward_id', ['wardId'])
@Index('idx_posts_created_at', ['createdAt'])
@Check(
  'chk_posts_title',
  `char_length(btrim("title")) BETWEEN 10 AND 150`,
)
@Check(
  'chk_posts_description',
  `char_length(btrim("description")) BETWEEN 30 AND 5000`,
)
@Check(
  'chk_posts_address_detail',
  `char_length(btrim("address_detail")) BETWEEN 1 AND 255`,
)
@Check(
  'chk_posts_area',
  `"area" BETWEEN 1 AND 10000`,
)
@Check(
  'chk_posts_rent_price',
  `"rent_price" BETWEEN 1 AND 1000000000`,
)
@Check(
  'chk_posts_deposit',
  `"deposit" IS NULL OR
   "deposit" BETWEEN 0 AND 1000000000`,
)
@Check(
  'chk_posts_electricity_price',
  `"electricity_price" IS NULL OR
   ("electricity_price" >= 0 AND
    "electricity_price" < 'Infinity'::numeric)`,
)
@Check(
  'chk_posts_water_price',
  `"water_price" IS NULL OR
   ("water_price" >= 0 AND
    "water_price" < 'Infinity'::numeric)`,
)
@Check(
  'chk_posts_contact_phone',
  `"contact_phone" ~ '^0[0-9]{9}$'`,
)
@Check(
  'chk_posts_zalo_phone',
  `"zalo_phone" IS NULL OR
   "zalo_phone" ~ '^0[0-9]{9}$'`,
)
@Check(
  'chk_posts_moderation_status',
  `"moderation_status" IN ('PENDING', 'APPROVED', 'REJECTED')`,
)
@Check(
  'chk_posts_visibility_status',
  `"visibility_status" IN ('PUBLIC', 'HIDDEN')`,
)
@Check(
  'chk_posts_restriction_status',
  `"restriction_status" IN ('UNRESTRICTED', 'RESTRICTED')`,
)
@Check(
  'chk_posts_rental_status',
  `"rental_status" IN ('AVAILABLE', 'RENTED')`,
)
@Check(
  'chk_posts_content_version',
  `"content_version" >= 1`,
)
@Check(
  'chk_posts_restriction_version',
  `"restriction_version" >= 0`,
)
@Check(
  'chk_posts_soft_delete',
  `(
    "is_deleted" = FALSE AND "deleted_at" IS NULL
  ) OR (
    "is_deleted" = TRUE AND "deleted_at" IS NOT NULL
  )`,
)
export class Post {
  @PrimaryGeneratedColumn('identity', {
    type: 'bigint',
    generatedIdentity: 'ALWAYS',
  })
  id: string;

  // 1. Ownership and catalog references

  @Column({
    name: 'owner_id',
    type: 'bigint',
  })
  ownerId: string;

  @ManyToOne(() => Account, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'owner_id',
    referencedColumnName: 'id',
  })
  owner: Account;

  @Column({
    name: 'rental_type_id',
    type: 'bigint',
  })
  rentalTypeId: string;

  @ManyToOne(() => RentalType, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'rental_type_id',
    referencedColumnName: 'id',
  })
  rentalType: RentalType;

  @Column({
    name: 'ward_id',
    type: 'bigint',
  })
  wardId: string;

  @ManyToOne(() => Ward, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'ward_id',
    referencedColumnName: 'id',
  })
  ward: Ward;

  // 2. General information

  @Column({
    type: 'varchar',
    length: 150,
  })
  title: string;

  @Column({
    type: 'text',
  })
  description: string;

  @Column({
    name: 'address_detail',
    type: 'varchar',
    length: 255,
  })
  addressDetail: string;

  @Column({
    type: 'numeric',
    precision: 7,
    scale: 2,
  })
  area: string;

  // 3. Rental price and other costs

  @Column({
    name: 'rent_price',
    type: 'bigint',
  })
  rentPrice: string;

  @Column({
    type: 'bigint',
    nullable: true,
  })
  deposit: string | null;

  @Column({
    name: 'electricity_price',
    type: 'numeric',
    nullable: true,
  })
  electricityPrice: string | null;

  @Column({
    name: 'water_price',
    type: 'numeric',
    nullable: true,
  })
  waterPrice: string | null;

  @Column({
    name: 'other_costs',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  otherCosts: string | null;

  // 4. Contact information

  @Column({
    name: 'contact_name',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  contactName: string | null;

  @Column({
    name: 'contact_phone',
    type: 'varchar',
    length: 10,
  })
  contactPhone: string;

  @Column({
    name: 'zalo_phone',
    type: 'varchar',
    length: 10,
    nullable: true,
  })
  zaloPhone: string | null;

  // 5. Post statuses

  @Column({
    name: 'moderation_status',
    type: 'varchar',
    length: 15,
    default: ModerationStatus.PENDING,
  })
  moderationStatus: ModerationStatus;

  @Column({
    name: 'visibility_status',
    type: 'varchar',
    length: 10,
    default: VisibilityStatus.PUBLIC,
  })
  visibilityStatus: VisibilityStatus;

  @Column({
    name: 'restriction_status',
    type: 'varchar',
    length: 15,
    default: RestrictionStatus.UNRESTRICTED,
  })
  restrictionStatus: RestrictionStatus;

  @Column({
    name: 'rental_status',
    type: 'varchar',
    length: 10,
    default: RentalStatus.AVAILABLE,
  })
  rentalStatus: RentalStatus;

  @Column({
    name: 'is_deleted',
    type: 'boolean',
    default: false,
  })
  isDeleted: boolean;

  // 6. Version control

  @Column({
    name: 'content_version',
    type: 'bigint',
    default: '1',
  })
  contentVersion: string;

  @Column({
    name: 'restriction_version',
    type: 'bigint',
    default: '0',
  })
  restrictionVersion: string;

  // 7. Timestamps

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
    default: () => 'NOW()',
  })
  createdAt: Date;

  @UpdateDateColumn({
    name: 'updated_at',
    type: 'timestamptz',
    default: () => 'NOW()',
  })
  updatedAt: Date;

  @Column({
    name: 'deleted_at',
    type: 'timestamptz',
    nullable: true,
  })
  deletedAt: Date | null;
}
