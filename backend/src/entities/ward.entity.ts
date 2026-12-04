
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';

import { Province } from './province.entity';

@Entity('wards')
@Index('idx_wards_province_id', ['provinceId'])
export class Ward {
  @PrimaryGeneratedColumn('identity', {
    type: 'bigint',
    generatedIdentity: 'ALWAYS',
  })
  id: string;

  @Column({
    name: 'province_id',
    type: 'bigint',
  })
  provinceId: string;

  @ManyToOne(() => Province, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'province_id',
    referencedColumnName: 'id',
  })
  province: Province;

  @Column({
    type: 'varchar',
    length: 10,
    unique: true,
  })
  code: string;

  @Column({
    type: 'varchar',
    length: 150,
  })
  name: string;
}
