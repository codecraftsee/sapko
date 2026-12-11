import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, map } from 'rxjs';
import { IconComponent } from '../../shared/icon.component';
import { AdoptionService } from '../../core/services/adoption.service';
import { Species } from '../../core/models/api.models';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { ListingCardComponent } from '../../shared/listing-card.component';
import { ListingCardData, fromAdoption } from '../../shared/listing';

const PAGE_SIZE = 12;

@Component({
  selector: 'app-adoption-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, EmptyStateComponent, ListingCardComponent, IconComponent],
  template: `
    <!-- ===================== PAGE HEADER ===================== -->
    <section class="page-header">
      <div class="container">
        <span class="ui-eyebrow">Udomljavanje</span>
        <h1>Pronađite svog ljubimca.</h1>
        <p class="lead">
          Psi i mačke iz cele Srbije koji traže dom.
          @if (!loading() && !error() && listings().length > 0) {
            Trenutno aktivnih oglasa: <strong>{{ listings().length }}</strong>.
          }
        </p>
      </div>
    </section>

    <!-- ===================== TOOLBAR ===================== -->
    <section class="toolbar-bar">
      <div class="container toolbar">
        <div class="toolbar__filters" role="group" aria-label="Vrsta životinje">
          @for (opt of speciesOptions; track opt.label) {
            <button
              type="button"
              class="ui-tab"
              [attr.aria-pressed]="speciesFilter() === opt.value"
              (click)="setSpecies(opt.value)"
            >{{ opt.label }}</button>
          }
          @if (city(); as c) {
            <button
              type="button"
              class="ui-tab city-chip"
              aria-pressed="true"
              [attr.aria-label]="'Ukloni filter za grad ' + c"
              (click)="clearCity()"
            >
              <app-icon name="pin" [size]="16" />
              {{ c }}
              <app-icon name="x" [size]="16" />
            </button>
          }
        </div>
        @if (!loading() && listings().length > 0) {
          <span class="toolbar__meta">{{ listings().length }} oglasa{{ pagedRangeLabel() }}</span>
        }
      </div>
    </section>

    <!-- ===================== PETS GRID ===================== -->
    <section class="block block--tight-top">
      <div class="container">
        @if (loading()) {
          <p class="empty">Učitavanje…</p>
        } @else if (error()) {
          <app-empty-state
            icon="alert"
            title="Oglasi trenutno nisu dostupni"
            text="Nismo uspeli da učitamo oglase. Proverite vezu i pokušajte ponovo."
          >
            <button type="button" class="ui-btn ui-btn--outline" (click)="load()">Pokušaj ponovo</button>
          </app-empty-state>
        } @else if (paged().length === 0) {
          <app-empty-state
            icon="heart"
            title="Još nema oglasa za udomljavanje"
            [text]="emptyText()"
          >
            @if (speciesFilter() || city()) {
              <button type="button" class="ui-btn ui-btn--outline" (click)="showAll()">Prikaži sve</button>
            }
          </app-empty-state>
        } @else {
          <div class="pets-grid">
            @for (p of paged(); track p.id) {
              <app-listing-card [listing]="p" />
            }
          </div>

          @if (totalPages() > 1) {
            <nav class="pagination" aria-label="Stranice">
              <button type="button" class="page-btn" [disabled]="page() === 1" (click)="prevPage()">
                Prethodna
              </button>
              <div class="page-numbers">
                @for (n of pageNumbers(); track $index) {
                  @if (n === '…') {
                    <span class="page-ellipsis">…</span>
                  } @else {
                    <button
                      type="button"
                      class="page-num"
                      [class.is-active]="n === page()"
                      [attr.aria-current]="n === page() ? 'page' : null"
                      (click)="goToPage(+n)"
                    >{{ n }}</button>
                  }
                }
              </div>
              <button type="button" class="page-btn" [disabled]="page() === totalPages()" (click)="nextPage()">
                Sledeća
              </button>
            </nav>
          }
        }
      </div>
    </section>

    <!-- ===================== HELP STRIP ===================== -->
    <section class="block block--tight-top">
      <div class="container">
        <div class="help-strip">
          <div>
            <h2>Niste sigurni odakle da počnete?</h2>
            <p>Pogledajte kako Šapko radi i šta da pitate pre nego što udomite ljubimca.</p>
          </div>
          <div class="help-strip__actions">
            <a routerLink="/kako-radi" class="ui-btn ui-btn--primary">Kako Šapko radi</a>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [`
    :host { display: block; }
    .container { max-width: 1200px; margin: 0 auto; padding: 0 32px; }
    section.block { padding: 4.5rem 0; }
    section.block--tight-top { padding-top: 2rem; }

    /* ===== Page header ===== */
    .page-header {
      padding: 2.5rem 0 2rem;
      border-bottom: 1px solid var(--border);
    }
    .page-header h1 {
      font-size: clamp(2rem, 4vw, 2.8rem);
      margin: 0.6rem 0;
      letter-spacing: -0.025em;
      text-wrap: balance;
    }
    .page-header .lead {
      margin: 0;
      color: var(--text-muted);
      font-size: 1.02rem;
      max-width: 560px;
    }

    /* ===== Toolbar ===== */
    .toolbar-bar {
      background: var(--bg-card);
      border-bottom: 1px solid var(--border);
      padding: 0.85rem 0;
    }
    .toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      flex-wrap: wrap;
    }
    .toolbar__filters { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
    .toolbar__meta { font-size: 0.9rem; color: var(--text-muted); }
    .city-chip { gap: 6px; }

    /* ===== Pets grid ===== */
    .pets-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 20px;
    }

    /* ===== Pagination ===== */
    .pagination {
      margin-top: 2.5rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      flex-wrap: wrap;
    }
    .page-btn {
      display: inline-flex; align-items: center; gap: 0.4rem;
      min-height: 44px;
      padding: 0 1rem;
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      font: inherit; font-size: 0.9rem; font-weight: 500;
      color: var(--text);
      cursor: pointer;
    }
    .page-btn:hover:not(:disabled) { border-color: var(--primary); color: var(--primary); }
    .page-btn:disabled { opacity: 0.4; cursor: not-allowed; }
    .page-numbers { display: inline-flex; align-items: center; gap: 0.3rem; }
    .page-num {
      min-width: 44px; height: 44px;
      border-radius: var(--radius-sm);
      background: transparent;
      border: 1px solid transparent;
      font: inherit; font-size: 0.9rem; font-weight: 500;
      color: var(--text);
      cursor: pointer;
    }
    .page-num:hover { background: var(--bg-card); }
    .page-num.is-active { background: var(--primary); color: var(--on-primary); }
    .page-ellipsis { color: var(--text-muted); padding: 0 0.3rem; }

    /* ===== Help strip ===== */
    .help-strip {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: 1.75rem 2rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 2rem;
      flex-wrap: wrap;
    }
    .help-strip h2 { font-size: 1.3rem; margin: 0 0 0.3rem; }
    .help-strip p { margin: 0; color: var(--text-muted); font-size: 0.95rem; }
    .help-strip__actions { display: flex; gap: 0.6rem; flex-wrap: wrap; }

    .empty {
      text-align: center;
      color: var(--text-muted);
      padding: 3rem 1rem;
      font-size: 1rem;
    }

    /* ===== Responsive ===== */
    @media (max-width: 980px) {
      .pets-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 640px) {
      .container { padding: 0 20px; }
      .pets-grid { gap: 12px; }
      .help-strip { padding: 1.25rem; }
    }
  `],
})
export class AdoptionListComponent {
  private svc = inject(AdoptionService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  /** City from `?grad=` (set by the home page search); stays in sync with the URL. */
  readonly city = toSignal(
    this.route.queryParamMap.pipe(map((p) => p.get('grad')?.trim() || undefined)),
    { initialValue: this.route.snapshot.queryParamMap.get('grad')?.trim() || undefined },
  );

  readonly speciesOptions: { label: string; value: Species | undefined }[] = [
    { label: 'Svi', value: undefined },
    { label: 'Psi', value: 'dog' },
    { label: 'Mačke', value: 'cat' },
  ];

  loading = signal(true);
  error = signal(false);
  listings = signal<ListingCardData[]>([]);
  speciesFilter = signal<Species | undefined>(undefined);
  page = signal(1);
  private loadSub?: Subscription;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.loadSub?.unsubscribe());
    // Refetch whenever the species or city filter changes (the API filters by both).
    effect(() => {
      this.speciesFilter();
      this.city();
      this.load();
    });
  }

  totalPages = computed(() => Math.max(1, Math.ceil(this.listings().length / PAGE_SIZE)));

  paged = computed(() => {
    const start = (this.page() - 1) * PAGE_SIZE;
    return this.listings().slice(start, start + PAGE_SIZE);
  });

  pageNumbers = computed<(number | '…')[]>(() => {
    const total = this.totalPages();
    const current = this.page();
    if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1);
    const out: (number | '…')[] = [1];
    if (current > 3) out.push('…');
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    for (let i = start; i <= end; i++) out.push(i);
    if (current < total - 2) out.push('…');
    out.push(total);
    return out;
  });

  pagedRangeLabel = computed(() => {
    const total = this.listings().length;
    if (total <= PAGE_SIZE) return '';
    const start = (this.page() - 1) * PAGE_SIZE + 1;
    const end = Math.min(this.page() * PAGE_SIZE, total);
    return ` · prikazano ${start}–${end}`;
  });

  emptyText = computed(() => {
    const s = this.speciesFilter();
    const where = this.city() ? ` u gradu ${this.city()}` : '';
    if (s === 'dog') return `Trenutno nema pasa za udomljavanje${where}. Pogledajte ponovo kasnije.`;
    if (s === 'cat') return `Trenutno nema mačaka za udomljavanje${where}. Pogledajte ponovo kasnije.`;
    if (where) return `Trenutno nema oglasa za udomljavanje${where}.`;
    return 'Kad neko objavi ljubimca za udomljavanje, pojaviće se ovde.';
  });

  setSpecies(s: Species | undefined): void {
    this.speciesFilter.set(s);
    this.page.set(1);
  }

  clearCity(): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: { grad: null }, queryParamsHandling: 'merge' });
  }

  showAll(): void {
    this.setSpecies(undefined);
    if (this.city()) this.clearCity();
  }

  goToPage(n: number): void {
    this.page.set(n);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  prevPage(): void {
    if (this.page() > 1) this.goToPage(this.page() - 1);
  }

  nextPage(): void {
    if (this.page() < this.totalPages()) this.goToPage(this.page() + 1);
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);
    // Drop any slower earlier request so it can't overwrite the newer filter's results.
    this.loadSub?.unsubscribe();
    this.loadSub = this.svc.list({ species: this.speciesFilter(), city: this.city() }).subscribe({
      next: (rows) => {
        this.listings.set(rows.map(fromAdoption));
        this.loading.set(false);
        this.page.set(1);
      },
      error: () => {
        this.listings.set([]);
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }
}
