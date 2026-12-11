import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'app-account',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent],
  template: `
    <section class="account">
      <h1>Moj nalog</h1>
      @if (auth.user(); as u) {
        <div class="profile">
          <strong>{{ u.full_name || u.email }}</strong>
          <span class="meta">{{ u.email }}@if (u.city) { · {{ u.city }} }</span>
        </div>
      }

      <div class="sections">
        <article>
          <h2><app-icon name="search" [size]="20" /> Izgubili ste ili pronašli ljubimca?</h2>
          <p>Objavite oglas za par minuta. Oglas je odmah vidljiv na tabli Izgubljeno i nađeno.</p>
          <a routerLink="/prijavi" class="ui-btn ui-btn--primary">Objavi oglas</a>
        </article>
        <article>
          <h2><app-icon name="paw" [size]="20" /> Vaši oglasi i ljubimci</h2>
          <p>Pregled vaših oglasa, ljubimaca i donorske prijave biće dostupan na ovoj stranici.</p>
        </article>
      </div>

      <button type="button" class="ui-btn ui-btn--outline logout" (click)="logout()">
        <app-icon name="logout" [size]="18" /> Odjavi se
      </button>
    </section>
  `,
  styles: [`
    :host {
      display: block;
      max-width: 900px;
      margin: 0 auto;
      padding: 2rem 32px 4rem;
    }
    h1 { margin: 0 0 1rem; }
    .profile { display: flex; flex-direction: column; gap: 4px; }
    .profile strong { font-size: 18px; }
    .meta { color: var(--text-muted); }
    .sections {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 1.25rem;
      margin-top: 1.5rem;
    }
    article {
      background: var(--bg-card);
      padding: 1.5rem;
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 0.75rem;
    }
    article h2 {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 1.1rem;
      margin: 0;
    }
    article p { margin: 0; color: var(--text-muted); line-height: 1.55; }
    .logout { margin-top: 2rem; }
    @media (max-width: 640px) {
      :host { padding: 1.5rem 20px 3rem; }
    }
  `],
})
export class AccountComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
