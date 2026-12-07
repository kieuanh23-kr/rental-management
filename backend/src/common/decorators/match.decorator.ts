import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

export function Match(
  property: string,
  validationOptions?: ValidationOptions,
) {
  return function (
    object: object,
    propertyName: string,
  ): void {
    registerDecorator({
      name: 'match',
      target: object.constructor,
      propertyName,
      constraints: [property],
      options: validationOptions,

      validator: {
        validate(
          value: unknown,
          args: ValidationArguments,
        ): boolean {
          const [relatedPropertyName] = args.constraints;

          const relatedValue = (
            args.object as Record<string, unknown>
          )[relatedPropertyName];

          return (
            typeof value === 'string' &&
            typeof relatedValue === 'string' &&
            value === relatedValue
          );
        },

        defaultMessage(
          args: ValidationArguments,
        ): string {
          return `${args.property} không trùng khớp với ${args.constraints[0]}.`;
        },
      },
    });
  };
}