import { SchemaPath, required, validate } from '@angular/forms/signals';

/**
 * Like `required`, but also rejects text made only of spaces: the forms trim before sending,
 * so "   " would otherwise reach the API as an empty title or city.
 */
export const requiredText = (path: SchemaPath<string>, message: string): void => {
  required(path, { message });
  validate(path, ({ value }) => (value() && !value().trim() ? { kind: 'blank', message } : undefined));
};
