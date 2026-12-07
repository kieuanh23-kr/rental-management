
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Check,
  Index,
} from 'typeorm';

import {
  AccountRole,
  AccountStatus,
  AccountPurpose,
} from '../common/enums';

@Entity('accounts')
@Index('uq_accounts_email_ci', {
  synchronize: false,
})
@Index('uq_accounts_single_admin', ['role'], {
  unique: true,
  where: `"role" = 'ADMIN'`,
})

@Check(
  'chk_accounts_role',
  `"role" IN ('USER', 'ADMIN')`,
)
@Check(
  'chk_accounts_status',
  `"status" IN ('ACTIVE', 'LOCKED')`,
)
@Check(
  'chk_accounts_purpose',
  `"purpose" IN ('FIND_RENTAL', 'RENT_OUT', 'BOTH')`,
)
@Check(
  'chk_accounts_phone',
  `"phone" IS NULL OR "phone" ~ '^0[0-9]{9}$'`,
)
@Check(
  'chk_accounts_zalo_phone',
  `"zalo_phone" IS NULL OR "zalo_phone" ~ '^0[0-9]{9}$'`,
)
@Check(
  'chk_accounts_lock_reason',
  `"status" <> 'LOCKED' OR
   ("lock_reason" IS NOT NULL AND
    btrim("lock_reason") <> '')`,
)
@Check(
  'chk_accounts_role_fields',
  `(
    "role" = 'USER'
    AND "email" IS NOT NULL
    AND "username" IS NULL
    AND "full_name" IS NOT NULL
    AND "phone" IS NOT NULL
    AND "purpose" IS NOT NULL
    AND "is_email_verified" IS NOT NULL
  ) OR (
    "role" = 'ADMIN'
    AND "username" IS NOT NULL
    AND "email" IS NULL
    AND "full_name" IS NULL
    AND "phone" IS NULL
    AND "zalo_phone" IS NULL
    AND "purpose" IS NULL
    AND "is_email_verified" IS NULL
    AND "status" = 'ACTIVE'
    AND "lock_reason" IS NULL
  )`,
)
export class Account {
  @PrimaryGeneratedColumn('identity', {
    type: 'bigint',
    generatedIdentity: 'ALWAYS',
  })
  id: string;

  @Column({
    type: 'varchar',
    length: 254,
    nullable: true,
  })
  email: string | null;

  @Column({
    type: 'varchar',
    length: 32,
    unique: true,
    nullable: true,
  })
  username: string | null;

  @Column({
    name: 'password_hash',
    type: 'varchar',
    length: 255,
    select: false,
  })
  passwordHash: string;

  @Column({
    name: 'full_name',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  fullName: string | null;

  @Column({
    type: 'varchar',
    length: 10,
    unique: true,
    nullable: true,
  })
  phone: string | null;

  @Column({
    name: 'zalo_phone',
    type: 'varchar',
    length: 10,
    nullable: true,
  })
  zaloPhone: string | null;

  @Column({
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  purpose: AccountPurpose | null;

  @Column({
    type: 'varchar',
    length: 10,
    default: AccountRole.USER,
  })
  role: AccountRole;

  @Column({
    type: 'varchar',
    length: 10,
    default: AccountStatus.ACTIVE,
  })
  status: AccountStatus;

  @Column({
    name: 'is_email_verified',
    type: 'boolean',
    nullable: true,
  })
  isEmailVerified: boolean | null;

  @Column({
    name: 'lock_reason',
    type: 'text',
    nullable: true,
  })
  lockReason: string | null;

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
}
