import { Matches, type ValidationOptions } from 'class-validator';

export function IsWorkDate(validationOptions?: ValidationOptions): PropertyDecorator {
  return Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Use YYYY-MM-DD',
    ...validationOptions,
  });
}
