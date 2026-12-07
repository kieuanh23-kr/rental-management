import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

export function MaxBytes(
  maxBytes: number,
  validationOptions?: ValidationOptions,
) {
  return function (
    object: object,
    propertyName: string,
  ): void {
    registerDecorator({
      name: 'maxBytes',
      target: object.constructor,
      propertyName,
      constraints: [maxBytes],
      options: validationOptions,

      validator: {
        validate(
          value: unknown,
          args: ValidationArguments,
        ): boolean {
          const [max] = args.constraints;

          return (
            typeof value === 'string' &&
            Buffer.byteLength(value, 'utf8') <= max
          );
        },

        defaultMessage(
          args: ValidationArguments,
        ): string {
          return `${args.property} không được vượt quá ${args.constraints[0]} byte.`;
        },
      },
    });
  };
}