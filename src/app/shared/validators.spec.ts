import { Injector, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { requiredText } from './validators';

describe('requiredText', () => {
  const titleField = (value: string) => {
    const model = signal({ title: value });
    const f = form(model, (p) => requiredText(p.title, 'Unesite naslov.'), {
      injector: TestBed.inject(Injector),
    });
    return f.title();
  };

  it('rejects empty and blank text with the given message', () => {
    for (const value of ['', '   ', '\n\t']) {
      const field = titleField(value);
      expect(field.invalid()).toBe(true);
      expect(field.errors()[0].message).toBe('Unesite naslov.');
    }
  });

  it('accepts text with surrounding spaces', () => {
    expect(titleField('  Izgubljen pas  ').valid()).toBe(true);
  });
});
