import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UrgentService } from '../../core/services/urgent.service';
import { ThemeService } from '../../core/services/theme.service';
import { UrgentRequest, UrgentType } from '../../core/models/api.models';

const TYPE_META: Record<UrgentType, { icon: string; label: string }> = {
  blood: { icon: 'bloodtype', label: 'Krv' },
  food_donation: { icon: 'restaurant', label: 'Hrana' },
  lost_pet: { icon: 'search', label: 'Izgubljeni' },
  injured_stray: { icon: 'medical_services', label: 'Povređeni' },
  medical_fundraising: { icon: 'vaccines', label: 'Lečenje' },
  other: { icon: 'help', label: 'Ostalo' },
};

@Component({
  selector: 'app-urgent-board',
  imports: [RouterLink],
  template: `
    <header class="page-header">
      <h1>
        @if (theme.theme() === 'dog') { Hitno · Psi }
        @else { Hitno · Mačke }
      </h1>
      <p>Sve hitne potrebe na jednom mestu — uključujući i opšte pozive (bez vezane vrste).</p>
      <div class="tabs">
        <button class="pill" [class.is-active]="!type()" (click)="setType(undefined)">Sve</button>
        @for (t of types; track t) {
          <button class="pill" [class.is-active]="type() === t" (click)="setType(t)">
            <span class="icon icon--sm">{{ meta[t].icon }}</span> {{ meta[t].label }}
          </button>
        }
      </div>
    </header>

    @if (loading()) { <p class="muted">Učitavanje…</p> }
    @else if (visible().length === 0) {
      <p class="empty">
        @if (theme.theme() === 'dog') { Trenutno nema otvorenih zahteva za pse. }
        @else { Trenutno nema otvorenih zahteva za mačke. }
      </p>
    }
    @else {
      <div class="list">
        @for (r of visible(); track r.id) {
          <a [routerLink]="['/urgentno', r.id]" class="row" [class.is-blood]="r.type === 'blood'">
            <div class="badge">
              <span class="icon icon--sm">{{ meta[r.type].icon }}</span>
              {{ meta[r.type].label }}
            </div>
            <div class="main">
              <h3>{{ r.title }}</h3>
              <p class="meta">{{ r.city }} · {{ formatDate(r.created_at) }}</p>
              <p class="desc">{{ r.description }}</p>
            </div>
          </a>
        }
      </div>
    }
  `,
  styles: [`
    :host { display: block; max-width: 1000px; margin: 0 auto; padding: 2rem; }
    .tabs { display: flex; gap: 0.5rem; margin-top: 1rem; flex-wrap: wrap; }

    .list { display: flex; flex-direction: column; gap: 0.85rem; margin-top: 1.5rem; }
    .row {
      display: flex; gap: 1rem; padding: 1.15rem;
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      box-shadow: var(--shadow-sm);
      text-decoration: none; color: inherit;
      transition: transform var(--transition-fast), box-shadow var(--transition-fast), border-color var(--transition-fast);
    }
    .row:hover {
      transform: translateY(-1px);
      box-shadow: var(--shadow-md);
      border-color: var(--primary-soft-border);
    }
    .row.is-blood {
      border-color: var(--urgent-soft-border);
      background: var(--urgent-soft-bg);
    }
    .row.is-blood:hover { border-color: var(--urgent); }

    .badge {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      font-weight: 600; font-size: 0.85rem;
      color: var(--primary-hover);
      padding: 0.4rem 0.75rem;
      background: var(--primary-soft-bg);
      border-radius: var(--radius-pill);
      height: fit-content;
    }
    .row.is-blood .badge {
      background: #FFFFFF;
      color: var(--urgent);
    }

    .main h3 { margin: 0 0 0.25rem; font-size: 1.05rem; }
    .meta { margin: 0 0 0.5rem; font-size: 0.85rem; color: var(--text-muted); }
    .desc { margin: 0; font-size: 0.9rem; color: var(--text-muted); }
    .empty { text-align: center; color: var(--text-muted); padding: 3rem; }
  `],
})
export class UrgentBoardComponent {
  private svc = inject(UrgentService);
  theme = inject(ThemeService);

  items = signal<UrgentRequest[]>([]);
  type = signal<UrgentType | undefined>(undefined);
  loading = signal(true);

  readonly types: UrgentType[] = ['blood', 'food_donation', 'lost_pet', 'injured_stray', 'medical_fundraising'];
  readonly meta = TYPE_META;

  // Show requests that match the active species OR have no species (general).
  readonly visible = computed<UrgentRequest[]>(() => {
    const species = this.theme.species();
    return this.items().filter(r => !r.species || r.species === species);
  });

  constructor() {
    effect(() => {
      const type = this.type();
      this.loading.set(true);
      this.svc.list({ type }).subscribe({
        next: (res) => {
          this.items.set(res);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
    });
  }

  setType(t: UrgentType | undefined) {
    this.type.set(t);
  }

  formatDate(iso: string) {
    return new Date(iso).toLocaleDateString('sr-RS');
  }
}
