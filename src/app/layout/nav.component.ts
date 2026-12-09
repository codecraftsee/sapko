import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { ThemeService } from '../core/services/theme.service';

@Component({
  selector: 'app-nav',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="nav">
      <a routerLink="/" class="brand">
        <span class="icon icon--lg icon--filled brand-mark">pets</span>
        <span class="brand-text">Šapko</span>
      </a>

      <div class="links">
        <a routerLink="/udomi" routerLinkActive="active">Udomljavanje</a>
        <a routerLink="/urgentno" routerLinkActive="active">Hitno</a>
        <a routerLink="/donori" routerLinkActive="active">Donori krvi</a>
      </div>

      <div class="auth">
        <div class="theme-toggle" role="group" aria-label="Promeni temu">
          <button
            type="button"
            class="theme-btn"
            [class.is-active]="theme.theme() === 'dog'"
            (click)="theme.set('dog')"
            aria-label="Pas tema"
            title="Pas"><span class="icon">pets</span><span class="theme-label">Pas</span></button>
          <button
            type="button"
            class="theme-btn"
            [class.is-active]="theme.theme() === 'cat'"
            (click)="theme.set('cat')"
            aria-label="Mačka tema"
            title="Mačka"><span class="icon">cruelty_free</span><span class="theme-label">Mačka</span></button>
        </div>

        @if (auth.isLoggedIn()) {
          <a routerLink="/moj-nalog" class="link">Moj nalog</a>
          <button class="btn btn--sm btn--ghost" (click)="auth.logout()">Odjavi se</button>
        } @else {
          <a routerLink="/prijava" class="link">Prijava</a>
          <a routerLink="/registracija" class="btn btn--sm">Registracija</a>
        }
      </div>
    </nav>
  `,
  styles: [`
    .nav {
      display: flex; align-items: center; justify-content: space-between;
      padding: 0.9rem 2rem;
      background: var(--bg-card);
      border-bottom: 1px solid var(--border);
      position: sticky; top: 0; z-index: 10;
      backdrop-filter: saturate(1.1);
    }
    .brand {
      display: inline-flex; align-items: center; gap: 0.5rem;
      font-size: 1.35rem; font-weight: 700;
      color: var(--primary);
      text-decoration: none;
      letter-spacing: -0.02em;
    }
    .brand-mark { font-size: 1.55rem; }
    .links { display: flex; gap: 1.5rem; }
    .links a {
      color: var(--text); text-decoration: none;
      padding: 0.5rem 0;
      font-weight: 500;
      position: relative;
      transition: color var(--transition-fast);
    }
    .links a:hover { color: var(--primary); }
    .links a.active {
      color: var(--primary);
    }
    .links a.active::after {
      content: "";
      position: absolute; left: 0; right: 0; bottom: -2px;
      height: 2px; background: var(--primary);
      border-radius: 2px;
    }

    .auth { display: flex; gap: 0.75rem; align-items: center; }
    .link {
      color: var(--text); text-decoration: none; font-weight: 500;
      padding: 0.5rem 0.25rem;
    }
    .link:hover { color: var(--primary); }

    .theme-toggle {
      display: inline-flex;
      padding: 3px;
      background: var(--bg-base);
      border: 1px solid var(--border);
      border-radius: var(--radius-pill);
      margin-right: 0.25rem;
    }
    .theme-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      border: none;
      background: transparent;
      padding: 0.35rem 0.75rem;
      color: var(--text-muted);
      font: inherit;
      font-size: 0.82rem;
      font-weight: 500;
      line-height: 1;
      border-radius: var(--radius-pill);
      cursor: pointer;
      transition: background var(--transition-fast), color var(--transition-fast);
    }
    .theme-btn .icon { font-size: 1.1rem; }
    .theme-btn:hover { color: var(--text); }
    .theme-btn.is-active {
      background: var(--primary);
      color: var(--on-primary);
    }
    .theme-label { letter-spacing: 0.01em; }
    @media (max-width: 720px) {
      .theme-label { display: none; }
    }

    @media (max-width: 720px) {
      .nav { padding: 0.75rem 1rem; gap: 0.5rem; flex-wrap: wrap; }
      .links { order: 3; width: 100%; justify-content: center; gap: 1rem; }
    }
  `],
})
export class NavComponent {
  auth = inject(AuthService);
  theme = inject(ThemeService);
}
