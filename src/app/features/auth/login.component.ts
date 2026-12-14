import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormField, FormRoot, email, form, required } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { safeReturnUrl } from '../../core/guards/auth.guard';
import { apiMessage } from '../../shared/api-error';
import { FORM_A11Y } from '../../shared/form-a11y';

@Component({
  selector: 'app-login',
  imports: [FormRoot, FormField, FORM_A11Y, RouterLink],
  template: `
    <div class="ui-auth">
      <h1>Prijava</h1>
      <form [formRoot]="f">
        <label class="ui-field">
          <span class="ui-label">Email</span>
          <input class="ui-input" type="email" autocomplete="email" [formField]="f.email" />
          @if (f.email().touched() && f.email().invalid()) {
            <span class="ui-error">{{ f.email().errors()[0].message }}</span>
          }
        </label>
        <label class="ui-field">
          <span class="ui-label">Lozinka</span>
          <input class="ui-input" type="password" autocomplete="current-password" [formField]="f.password" />
          @if (f.password().touched() && f.password().invalid()) {
            <span class="ui-error">{{ f.password().errors()[0].message }}</span>
          }
        </label>
        @if (error()) {
          <p class="ui-alert ui-alert--error" role="alert">{{ error() }}</p>
        }
        <button type="submit" class="ui-btn ui-btn--primary ui-btn--lg" [disabled]="f().submitting()">
          {{ f().submitting() ? 'Prijavljujem…' : 'Prijavi se' }}
        </button>
      </form>
      <p class="alt">
        Nemate nalog? <a routerLink="/registracija" [queryParams]="returnParams()">Registrujte se</a>
      </p>
    </div>
  `,
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private readonly model = signal({ email: '', password: '' });
  protected readonly f = form(
    this.model,
    (p) => {
      required(p.email, { message: 'Unesite email.' });
      email(p.email, { message: 'Unesite ispravan email.' });
      required(p.password, { message: 'Unesite lozinku.' });
    },
    { submission: { action: async () => this.login() } },
  );
  protected readonly error = signal<string | null>(null);
  private readonly returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
  protected readonly returnParams = computed(() => (this.returnUrl ? { returnUrl: this.returnUrl } : {}));

  private async login(): Promise<undefined> {
    this.error.set(null);
    const { email: mail, password } = this.model();
    try {
      await firstValueFrom(this.auth.login(mail.trim(), password));
      this.auth.loadCurrentUser().subscribe();
      // Back to the page that sent them here (e.g. "Objavi oglas"), set by authGuard.
      await this.router.navigateByUrl(safeReturnUrl(this.returnUrl));
    } catch (e) {
      this.error.set(apiMessage(e) ?? 'Prijava nije uspela. Proverite internet vezu.');
    }
    return undefined;
  }
}
