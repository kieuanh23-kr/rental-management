import {
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

import {
  IsPositiveBigInt,
  isPositiveBigInt,
} from '../../../common/decorators/is-positive-bigint.decorator';

@ValidatorConstraint({
  name: 'nonNegativeBigInt',
  async: false,
})
class NonNegativeBigIntConstraint
  implements ValidatorConstraintInterface
{
  validate(value: unknown): boolean {
    return value === '0' || isPositiveBigInt(value);
  }
}

export class ModerationVersionDto {
  @IsPositiveBigInt()
  contentVersion!: string;

  @Validate(NonNegativeBigIntConstraint, {
    message: 'Phiên bản hạn chế phải là số nguyên không âm hợp lệ.',
  })
  restrictionVersion!: string;
}

export class ReviewVersionDto
  extends ModerationVersionDto
{
  @IsPositiveBigInt()
  submissionId!: string;
}