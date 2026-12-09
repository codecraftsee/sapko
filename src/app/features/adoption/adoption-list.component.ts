import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdoptionService } from '../../core/services/adoption.service';
import { ThemeService } from '../../core/services/theme.service';
import { AdoptionListing } from '../../core/models/api.models';

@Component({
  selector: 'app-adoption-list',
  imports: [RouterLink],
  template: `
    <header class="page-header">
      <h1>
        @if (theme.theme() === 'dog') { Udomi psa }
        @else { Udomi mačku }
      </h1>
      <p>
        @if (theme.theme() === 'dog') {
          Psi koji traže svoj zauvek dom.
        } @else {
          Mačke koje traže svoj zauvek dom.
        }
      </p>
    </header>

    @if (loading()) { <p class="muted">Učitavanje…</p> }
    @else if (listings().length === 0) {
      <p class="empty">
        @if (theme.theme() === 'dog') { Trenutno nema otvorenih oglasa za pse. }
        @else { Trenutno nema otvorenih oglasa za mačke. }
      </p>
    }
    @else {
      <div class="grid">
        @for (l of listings(); track l.id) {
          <a [routerLink]="['/udomi', l.id]" class="listing">
            @if (l.pet?.photos?.[0]) {
              <img [src]="l.pet!.photos[0].url" [alt]="l.pet!.name" />
            } @else {
              <div class="placeholder"><span class="icon icon--filled">pets</span></div>
            }
            <div class="body">
              <h3>{{ l.pet?.name }}</h3>
              <p class="meta">{{ l.city }}</p>
              <p class="desc">{{ l.pet?.description }}</p>
            </div>
          </a>
        }
      </div>
    }
  `,
  styles: [`
    :host { display: block; max-width: 1100px; margin: 0 auto; padding: 2rem; }

    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 1.25rem;
      margin-top: 1.5rem;
    }
    .listing {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      overflow: hidden;
      text-decoration: none;
      color: inherit;
      display: block;
      box-shadow: var(--shadow-sm);
      transition: transform var(--transition-med), box-shadow var(--transition-med), border-color var(--transition-med);
    }
    .listing:hover {
      transform: translateY(-2px);
      box-shadow: var(--shadow-md);
      border-color: var(--primary-soft-border);
    }
    .listing img { width: 100%; height: 200px; object-fit: cover; display: block; }
    .placeholder {
      width: 100%; height: 200px;
      background: var(--primary-soft-bg);
      color: var(--primary);
      display: flex; align-items: center; justify-content: center;
    }
    .placeholder .icon { font-size: 3rem; }
    .body { padding: 1.1rem 1.15rem 1.25rem; }
    .body h3 { margin: 0 0 0.25rem; font-size: 1.05rem; }
    .meta { margin: 0 0 0.5rem; font-size: 0.85rem; color: var(--text-muted); }
    .desc {
      margin: 0; font-size: 0.9rem; color: var(--text-muted);
      display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2;
      -webkit-box-orient: vertical; overflow: hidden;
    }
    .empty { text-align: center; color: var(--text-muted); padding: 3rem; }
  `],
})
export class AdoptionListComponent {
  private svc = inject(AdoptionService);
  theme = inject(ThemeService);

  listings = signal<AdoptionListing[]>([]);
  loading = signal(true);

  constructor() {
    effect(() => {
      const species = this.theme.species();
      this.loading.set(true);
      this.svc.list({ species }).subscribe({
        next: (res) => {
          this.listings.set(res);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
    });
  }
}
