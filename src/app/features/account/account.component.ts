import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-account',
  template: `
    <section class="account">
      <header class="page-header">
        <h1>Moj nalog</h1>
        @if (auth.user(); as u) {
          <p><strong>{{ u.full_name || u.email }}</strong></p>
          <p class="meta">{{ u.email }} · {{ u.city || 'nepoznat grad' }}</p>
        }
      </header>

      <div class="sections">
        <article class="card">
          <span class="tile tile--sm">
            <span class="icon icon--filled">{{ theme.theme() === 'dog' ? 'pets' : 'cruelty_free' }}</span>
          </span>
          <h2>
            @if (theme.theme() === 'dog') { Moji psi } @else { Moje mačke }
          </h2>
          <p class="muted">
            @if (theme.theme() === 'dog') {
              Uskoro: upravljanje vašim psima i oglasima.
            } @else {
              Uskoro: upravljanje vašim mačkama i oglasima.
            }
          </p>
        </article>
        <article class="card">
          <span class="tile tile--sm"><span class="icon icon--filled">bloodtype</span></span>
          <h2>Donorska registracija</h2>
          <p class="muted">
            @if (theme.theme() === 'dog') {
              Uskoro: prijavite svog psa kao donora krvi.
            } @else {
              Uskoro: prijavite svoju mačku kao donora krvi.
            }
          </p>
        </article>
        <article class="card">
          <span class="tile tile--sm"><span class="icon icon--filled">mail</span></span>
          <h2>Poruke</h2>
          <p class="muted">Uskoro: razgovori sa zainteresovanim udomiteljima.</p>
        </article>
      </div>
    </section>
  `,
  styles: [`
    :host { display: block; max-width: 900px; margin: 0 auto; padding: 2rem; }
    .meta { color: var(--text-muted); margin: 0.15rem 0 0; }
    .sections {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 1.25rem;
      margin-top: 1.5rem;
    }
    .card h2 { margin: 0 0 0.35rem; font-size: 1.1rem; }
  `],
})
export class AccountComponent {
  auth = inject(AuthService);
  theme = inject(ThemeService);
}
