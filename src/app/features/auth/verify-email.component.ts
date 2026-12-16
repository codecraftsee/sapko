import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { apiMessage, apiStatus } from '../../shared/api-error';

type State = 'loading' | 'verified' | 'failed';

/** Opened from the link in the verification email: /potvrda-emaila?token=… */
@Component({
  selector: 'app-verify-email',
  imports: [RouterLink],
  template: `
    <div class="ui-auth">
      <h1>Potvrda email adrese</h1>
      @switch (state()) {
        @case ('loading') {
          <p role="status" aria-busy="true">Potvrđujem vašu email adresu…</p>
        }
        @case ('verified') {
          <p class="ui-alert ui-alert--info" role="status">{{ message() }}</p>
          <a class="ui-btn ui-btn--primary ui-btn--lg" [routerLink]="hasSession ? '/moj-nalog' : '/prijava'">
            {{ hasSession ? 'Na moj nalog' : 'Prijavite se' }}
          </a>
        }
        @case ('failed') {
          <p class="ui-alert ui-alert--error" role="alert">{{ message() }}</p>
          @if (hasSession) {
            <p>Novi link možete zatražiti na stranici <a routerLink="/moj-nalog">Moj nalog</a>.</p>
          } @else {
            <p>
              Novi link možete zatražiti na stranici Moj nalog, posle
              <a routerLink="/prijava" [queryParams]="{ returnUrl: '/moj-nalog' }">prijave</a>.
            </p>
          }
        }
      }
    </div>
  `,
})
export class VerifyEmailComponent {
  protected readonly auth = inject(AuthService);

  /** From the `token` query parameter (component input binding); repeated, it is an array. */
  readonly token = input<string | string[]>();

  protected readonly state = signal<State>('loading');
  protected readonly message = signal('');
  /**
   * A stored session, not `auth.isLoggedIn()`: when the link opens a fresh tab, the app's
   * /me request may still be in flight while this page already has its answer.
   */
  protected readonly hasSession = this.auth.accessToken !== null;
  private run = 0;

  constructor() {
    // The router reuses this page when only ?token= changes, so verify on every new token.
    effect(() => {
      const token = this.token();
      untracked(() => void this.verify(token));
    });
  }

  private async verify(raw: string | string[] | undefined): Promise<void> {
    const run = ++this.run;
    this.state.set('loading');
    const token = (Array.isArray(raw) ? raw[0] : raw)?.trim();
    if (!token) {
      this.show(run, 'failed', 'Link nije potpun. Otvorite ga direktno iz emaila.');
      return;
    }
    try {
      const res = await firstValueFrom(this.auth.verifyEmail(token));
      this.show(run, 'verified', res.message);
      // Refresh is_verified, so "Moj nalog" stops asking to confirm.
      if (this.hasSession) this.auth.loadCurrentUser().subscribe({ error: () => undefined });
    } catch (e) {
      this.show(run, 'failed', failureText(e));
    }
  }

  /** Only the newest verification may change the page (an older one can answer later). */
  private show(run: number, state: State, text: string): void {
    if (run !== this.run) return;
    this.message.set(text);
    this.state.set(state);
  }
}

function failureText(e: unknown): string {
  if (apiStatus(e) === 0) return 'Potvrda nije uspela. Proverite internet vezu i otvorite link ponovo.';
  const detail = apiMessage(e);
  if (detail === 'Token je istekao') return 'Link je istekao (važi 24 sata).';
  if (detail === 'Nevažeći verifikacioni token') {
    return 'Link nije važeći. Ako ste u međuvremenu zatražili novi, otvorite link iz najnovijeg emaila.';
  }
  return detail ?? 'Potvrda nije uspela. Pokušajte ponovo.';
}
