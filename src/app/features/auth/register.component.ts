import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormField, FormRoot, email, form, maxLength, minLength, required, validate } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { safeReturnUrl } from '../../core/guards/auth.guard';
import { apiMessage } from '../../shared/api-error';
import { FORM_A11Y } from '../../shared/form-a11y';

const PHONE = /^\+?[\d\s/-]{6,20}$/;

@Component({
  selector: 'app-register',
  imports: [FormRoot, FormField, FORM_A11Y, RouterLink],
  template: `
    <div class="ui-auth">
      <h1>Registracija</h1>
      <form [formRoot]="f">
        <label class="ui-field">
          <span class="ui-label">Email</span>
          <input class="ui-input" type="email" autocomplete="email" [formField]="f.email" />
          @if (f.email().touched() && f.email().invalid()) {
            <span class="ui-error">{{ f.email().errors()[0].message }}</span>
          }
        </label>
        <label class="ui-field">
          <span class="ui-label">Ime i prezime</span>
          <input class="ui-input" type="text" autocomplete="name" [formField]="f.full_name" />
          @if (f.full_name().touched() && f.full_name().invalid()) {
            <span class="ui-error">{{ f.full_name().errors()[0].message }}</span>
          }
        </label>
        <label class="ui-field">
          <span class="ui-label">Grad</span>
          <input class="ui-input" type="text" autocomplete="address-level2" [formField]="f.city" />
          @if (f.city().touched() && f.city().invalid()) {
            <span class="ui-error">{{ f.city().errors()[0].message }}</span>
          }
        </label>
        <label class="ui-field">
          <span class="ui-label">Telefon <small>(nije obavezno)</small></span>
          <input class="ui-input" type="tel" autocomplete="tel" placeholder="064 123 4567" [formField]="f.phone" />
          @if (f.phone().touched() && f.phone().invalid()) {
            <span class="ui-error">{{ f.phone().errors()[0].message }}</span>
          } @else {
            <span class="ui-hint">Vide ga samo prijavljeni korisnici na vašim oglasima.</span>
          }
        </label>
        <label class="ui-field">
          <span class="ui-label">Lozinka</span>
          <input class="ui-input" type="password" autocomplete="new-password" [formField]="f.password" />
          @if (f.password().touched() && f.password().invalid()) {
            <span class="ui-error">{{ f.password().errors()[0].message }}</span>
          } @else {
            <span class="ui-hint">Najmanje 8 znakova.</span>
          }
        </label>
        <div class="ui-field">
          <label class="ui-check">
            <input type="checkbox" [formField]="f.acceptPrivacy" />
            <span>
              Pročitao/la sam
              <a routerLink="/privatnost" target="_blank" rel="noopener">politiku privatnosti</a>
              i prihvatam je.
            </span>
          </label>
          @if (f.acceptPrivacy().touched() && f.acceptPrivacy().invalid()) {
            <span class="ui-error">{{ f.acceptPrivacy().errors()[0].message }}</span>
          }
        </div>
        @if (error()) {
          <p class="ui-alert ui-alert--error" role="alert">{{ error() }}</p>
        }
        <button type="submit" class="ui-btn ui-btn--primary ui-btn--lg" [disabled]="f().submitting()">
          {{ f().submitting() ? 'Registrujem…' : 'Registruj se' }}
        </button>
      </form>
      <p class="alt">
        Već imate nalog? <a routerLink="/prijava" [queryParams]="returnParams()">Prijavite se</a>
      </p>
    </div>
  `,
})
export class RegisterComponent {
  readonly #auth = inject(AuthService);
  readonly #router = inject(Router);
  readonly #route = inject(ActivatedRoute);

  readonly #model = signal({ email: '', full_name: '', city: '', phone: '', password: '', acceptPrivacy: false });
  protected readonly f = form(
    this.#model,
    (p) => {
      required(p.email, { message: 'Unesite email.' });
      email(p.email, { message: 'Unesite ispravan email.' });
      required(p.full_name, { message: 'Unesite ime, da bi ljudi znali ko je objavio oglas.' });
      maxLength(p.full_name, 100, { message: 'Najviše 100 znakova.' });
      maxLength(p.city, 100, { message: 'Najviše 100 znakova.' });
      validate(p.phone, ({ value }) =>
        !value() || PHONE.test(value().trim()) ? undefined : { kind: 'phone', message: 'Unesite broj telefona, npr. 064 123 4567.' },
      );
      required(p.password, { message: 'Unesite lozinku.' });
      minLength(p.password, 8, { message: 'Lozinka mora imati najmanje 8 znakova.' });
      validate(p.acceptPrivacy, ({ value }) =>
        value() ? undefined : { kind: 'privacy', message: 'Da biste otvorili nalog, prihvatite politiku privatnosti.' },
      );
    },
    { submission: { action: async () => this.#register() } },
  );
  protected readonly error = signal<string | null>(null);
  readonly #returnUrl = this.#route.snapshot.queryParamMap.get('returnUrl');
  protected readonly returnParams = computed(() => (this.#returnUrl ? { returnUrl: this.#returnUrl } : {}));

  async #register(): Promise<undefined> {
    this.error.set(null);
    const m = this.#model();
    try {
      await firstValueFrom(
        this.#auth.register({
          email: m.email.trim(),
          password: m.password,
          full_name: m.full_name.trim(),
          city: m.city.trim() || undefined,
          phone: m.phone.trim() || undefined,
          accept_privacy: true,
        }),
      );
      this.#auth.loadCurrentUser().subscribe();
      await this.#router.navigateByUrl(safeReturnUrl(this.#returnUrl));
    } catch (e) {
      this.error.set(apiMessage(e) ?? 'Registracija nije uspela. Proverite internet vezu.');
    }
    return undefined;
  }
}
