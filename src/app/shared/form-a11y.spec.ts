import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormField, FormRoot, form, required } from '@angular/forms/signals';
import { FORM_A11Y } from './form-a11y';

@Component({
  imports: [FormRoot, FormField, FORM_A11Y],
  template: `
    <form [formRoot]="f">
      <input id="name" [formField]="f.name" />
      <input id="city" [formField]="f.city" />
      <button type="submit">Pošalji</button>
    </form>
  `,
})
class HostComponent {
  readonly model = signal({ name: 'Luka', city: '' });
  readonly f = form(this.model, (p) => {
    required(p.name);
    required(p.city);
  });
}

describe('form a11y directives', () => {
  it('marks a touched invalid field with aria-invalid and is-invalid', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const city = fixture.nativeElement.querySelector('#city') as HTMLInputElement;
    expect(city.getAttribute('aria-invalid')).toBeNull();

    fixture.componentInstance.f.city().markAsTouched();
    await fixture.whenStable();
    expect(city.getAttribute('aria-invalid')).toBe('true');
    expect(city.classList).toContain('is-invalid');

    const name = fixture.nativeElement.querySelector('#name') as HTMLInputElement;
    expect(name.getAttribute('aria-invalid')).toBeNull();
  });

  it('focuses the first invalid field when a submit is blocked', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();

    (fixture.nativeElement.querySelector('button') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(document.activeElement?.id).toBe('city');
    fixture.nativeElement.remove();
  });
});
