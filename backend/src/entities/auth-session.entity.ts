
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

import { Account } from './account.entity';

@Entity('auth_sessions')
@Index('idx_auth_sessions_account_id', ['accountId'])
@Check(
  'chk_auth_sessions_expires_at',
  `"expires_at" > "created_at"`,
)
@Check(
  'chk_auth_sessions_revoked_at',
  `"revoked_at" IS NULL OR
   "revoked_at" >= "created_at"`,
)
export class AuthSession {
  @PrimaryGeneratedColumn('identity', {
    type: 'bigint',
    generatedIdentity: 'ALWAYS',
  })
  id: string;

  @Column({
    name: 'account_id',
    type: 'bigint',
  })
  accountId: string;

  @ManyToOne(() => Account, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'account_id',
    referencedColumnName: 'id',
  })
  account: Account;

  @Column({
    name: 'expires_at',
    type: 'timestamptz',
  })
  expiresAt: Date;

  @Column({
    name: 'revoked_at',
    type: 'timestamptz',
    nullable: true,
  })
  revokedAt: Date | null;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
    default: () => 'NOW()',
  })
  createdAt: Date;
}
