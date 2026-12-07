import {
  registerDecorator,
  ValidationOptions,
} from 'class-validator';

export function isPositiveBigInt(
  value: unknown,
): value is string {
  const maxBigInt = '9223372036854775807';

  if (
    typeof value !== 'string' ||
    !/^[1-9][0-9]{0,18}$/.test(value)
  ) {
    return false;
  }

  return (
    value.length < maxBigInt.length ||
    value <= maxBigInt
  );
}

export function IsPositiveBigInt(
  validationOptions?: ValidationOptions,
) {
  return function (
    object: object,
    propertyName: string,
  ): void {
    registerDecorator({
      name: 'isPositiveBigInt',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown): boolean {
          return isPositiveBigInt(value);
        },

        defaultMessage(): string {
          return 'Giá trị định danh không hợp lệ.';
        },
      },
    });
  };
}