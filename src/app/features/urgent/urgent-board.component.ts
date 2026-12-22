import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { createIcons, icons } from 'lucide';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { UrgentService } from '../../core/services/urgent.service';
import { Species, UrgentRequest, UrgentType } from '../../core/models/api.models';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { relativeTime } from '../../shared/dates';
import { resolvePhotoUrl } from '../../shared/listing';

interface UrgentMeta {
  icon: string;
  label: string;
  ctaLabel: string;
}

const TYPE_META: Record<UrgentType, UrgentMeta> = {
  blood:               { icon: 'droplets',         label: 'Krv',        ctaLabel: 'Otvori oglas' },
  injured_stray:       { icon: 'stethoscope',      label: 'Povređeni',  ctaLabel: 'Detalji' },
  medical_fundraising: { icon: 'syringe',          label: 'Lečenje',    ctaLabel: 'Doniraj' },
  lost_pet:            { icon: 'search',           label: 'Izgubljeni', ctaLabel: 'Detalji' },
  food_donation:       { icon: 'utensils',         label: 'Hrana',      ctaLabel: 'Pomozi' },
  other:               { icon: 'alert-triangle',   label: 'Ostalo',     ctaLabel: 'Detalji' },
};

// Lost & found have dedicated boards (/izgubljeni, /pronadjeni); this board covers help-requests only.
const TYPE_ORDER: UrgentType[] = [
  'blood', 'medical_fundraising', 'food_donation', 'other',
];
const ALLOWED_TYPES = new Set<UrgentType>(TYPE_ORDER);

interface UrgentCard {
  id?: string;
  type: UrgentType;
  badge: string;
  badgeIcon: string;
  ctaLabel: string;
  time: string;
  title: string;
  description: string;
  city: string;
  species?: Species;
  featured?: boolean;
  photoUrl?: string;
}

const PAGE_SIZE = 9;

@Component({
  selector: 'app-urgent-board',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink, EmptyStateComponent],
  template: `
    <!-- ===================== PAGE HEADER ===================== -->
    <section class="page-header page-header--urgent">
      <div class="container">
        <div class="page-header__inner">
          <div>
            <span class="eyebrow eyebrow--urgent">
              <i data-lucide="alert-triangle" class="icon--sm"></i>
              Tabla hitnih
            </span>
            <h1>Ovo ne može da čeka.</h1>
            <p class="lead">
              Otvoreni pozivi za pomoć: donori krvi, lečenje, hrana i druga hitna pomoć za pse i mačke.
              @if (!loading() && !error() && totalCount() > 0) {
                Trenutno otvorenih poziva: <strong>{{ totalCount() }}</strong>.
              }
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- ===================== TYPE TABS ===================== -->
    <section class="type-tabs-bar">
      <div class="container">
        <div class="species-chips" role="group" aria-label="Vrsta životinje">
          @for (opt of speciesOptions; track opt.label) {
            <button
              type="button"
              class="ui-tab"
              [attr.aria-pressed]="speciesFilter() === opt.value"
              (click)="setSpecies(opt.value)"
            >{{ opt.label }}</button>
          }
        </div>

        <div class="type-tabs" role="tablist">
          <button
            class="type-tab"
            [class.is-active]="!typeFilter()"
            (click)="setType(undefined)"
          >
            Sve <span class="type-tab__count">{{ allTypeCount() }}</span>
          </button>
          @for (t of typeOrder; track t) {
            <button
              class="type-tab"
              [class.is-active]="typeFilter() === t"
              (click)="setType(t)"
            >
              <i [attr.data-lucide]="meta[t].icon"></i>
              {{ meta[t].label }}
              <span class="type-tab__count">{{ countOfType(t) }}</span>
            </button>
          }
        </div>

        @if (!loading() && filtered().length > 0) {
          <div class="toolbar__meta">
            <span><strong>{{ filtered().length }}</strong> otvorenih poziva{{ pagedRangeLabel() }}</span>
          </div>
        }
      </div>
    </section>

    <!-- ===================== URGENT GRID ===================== -->
    <section class="block urgent-section">
      <div class="container">
        @if (loading()) {
          <p class="empty">Učitavanje…</p>
        } @else if (error()) {
          <app-empty-state
            icon="alert"
            title="Pozivi trenutno nisu dostupni"
            text="Nismo uspeli da učitamo hitne pozive. Proverite vezu i pokušajte ponovo."
          >
            <button type="button" class="ui-btn ui-btn--outline" (click)="load()">Pokušaj ponovo</button>
          </app-empty-state>
        } @else if (paged().length === 0) {
          <app-empty-state
            icon="alert"
            title="Trenutno nema otvorenih hitnih poziva"
            text="Kad neko zatraži hitnu pomoć za ljubimca, poziv će se pojaviti ovde."
          >
            @if (speciesFilter() || typeFilter()) {
              <button type="button" class="ui-btn ui-btn--outline" (click)="resetFilters()">Prikaži sve</button>
            }
          </app-empty-state>
        } @else {
          <div class="urgent-grid urgent-grid--full">
            @for (u of paged(); track u.id) {
              <a
                [routerLink]="['/urgentno', u.id]"
                class="urgent-card"
                [class.urgent-card--featured]="u.featured"
                [attr.data-type]="u.type"
              >
                <div class="urgent-card__head">
                  <span class="urgent-badge">
                    <i [attr.data-lucide]="u.badgeIcon" class="icon--sm"></i>
                    {{ u.badge }}
                  </span>
                  <span class="urgent-time">
                    <i data-lucide="clock" class="icon--sm"></i>
                    {{ u.time }}
                  </span>
                </div>
                <h3>{{ u.title }}</h3>
                <p>{{ u.description }}</p>
                <div class="urgent-card__footer">
                  <span class="urgent-card__loc">
                    <i data-lucide="map-pin" class="icon--sm"></i>
                    {{ u.city }}
                  </span>
                  <span class="urgent-card__cta">
                    {{ u.ctaLabel }} <i data-lucide="arrow-right" class="icon--sm"></i>
                  </span>
                </div>
              </a>
            }
          </div>

          @if (totalPages() > 1) {
            <nav class="pagination" aria-label="Stranice">
              <button
                class="page-btn"
                [class.is-disabled]="page() === 1"
                [disabled]="page() === 1"
                (click)="prevPage()"
              >
                <i data-lucide="arrow-left" class="icon--sm"></i> Prethodna
              </button>
              <div class="page-numbers">
                @for (n of pageNumbers(); track $index) {
                  @if (n === '…') {
                    <span class="page-ellipsis">…</span>
                  } @else {
                    <button
                      class="page-num"
                      [class.is-active]="n === page()"
                      (click)="goToPage(+n)"
                    >{{ n }}</button>
                  }
                }
              </div>
              <button
                class="page-btn"
                [class.is-disabled]="page() === totalPages()"
                [disabled]="page() === totalPages()"
                (click)="nextPage()"
              >
                Sledeća <i data-lucide="arrow-right" class="icon--sm"></i>
              </button>
            </nav>
          }
        }
      </div>
    </section>

    <!-- ===================== POST URGENT CTA ===================== -->
    <section class="block block--tight-top">
      <div class="container">
        <div class="help-strip help-strip--urgent">
          <div>
            <h2>Vašem ljubimcu je potrebna pomoć?</h2>
            <p>Zatražite krv, pomoć za lečenje, hranu ili smeštaj. Poziv se pojavljuje ovde čim ga objavite.</p>
          </div>
          <div class="help-strip__actions">
            <a routerLink="/urgentno/novi" class="btn btn--ondark">
              <i data-lucide="megaphone"></i>
              Zatraži pomoć
            </a>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [`
    :host { display: block; }
    .container { max-width: 1180px; margin: 0 auto; padding: 0 1.5rem; }
    section.block { padding: 4.5rem 0; }
    section.block--tight-top { padding-top: 0; }
    .urgent-section { background: var(--bg-subtle); }

    /* ===== Page header ===== */
    .page-header {
      background:
        radial-gradient(circle at 12% 0%, color-mix(in srgb, var(--urgent) 14%, transparent) 0%, transparent 60%),
        var(--bg-base);
      padding: 2.5rem 1.5rem 2rem;
      border-bottom: 1px solid var(--border);
    }
    .page-header__inner {
      display: grid;
      grid-template-columns: 1.5fr 1fr;
      gap: 2.5rem;
      align-items: end;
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
      max-width: 540px;
    }
    .eyebrow {
      display: inline-flex; align-items: center; gap: 0.4rem;
      padding: 0.3rem 0.8rem;
      background: var(--primary-soft-bg);
      color: var(--primary-hover);
      border: 1px solid var(--primary-soft-border);
      border-radius: var(--radius-pill);
      font-size: 0.72rem; font-weight: 600;
      letter-spacing: 0.08em; text-transform: uppercase;
    }
    .eyebrow [data-lucide] { width: 0.95rem; height: 0.95rem; }
    .eyebrow--urgent {
      background: var(--urgent-soft-bg);
      color: var(--urgent);
      border-color: var(--urgent-soft-border);
    }
    .page-header__stats {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 0.6rem;
    }
    .ph-stat {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 0.85rem 1rem;
      text-align: center;
    }
    .ph-stat__num {
      display: block;
      font-size: 1.4rem;
      font-weight: 800;
      color: var(--primary);
      letter-spacing: -0.02em;
      line-height: 1;
    }
    .ph-stat__label {
      display: block;
      margin-top: 0.3rem;
      font-size: 0.74rem;
      color: var(--text-muted);
    }
    .ph-stat--urgent .ph-stat__num { color: var(--urgent); }

    /* ===== Type tabs ===== */
    .type-tabs-bar {
      background: var(--bg-card);
      border-bottom: 1px solid var(--border);
      padding: 1rem 1.5rem 0.75rem;
      position: sticky;
      top: 64px;
      z-index: 20;
    }
    .species-chips {
      display: flex; gap: 0.4rem; flex-wrap: wrap;
      margin-bottom: 0.7rem;
      padding-bottom: 0.7rem;
      border-bottom: 1px dashed var(--border);
    }
    .filter-chip {
      display: inline-flex; align-items: center; gap: 0.4rem;
      padding: 0.4rem 0.8rem;
      background: var(--bg-base);
      border: 1px solid var(--border);
      border-radius: var(--radius-pill);
      font: inherit; font-size: 0.85rem; font-weight: 500;
      color: var(--text);
      cursor: pointer;
      transition: all 0.15s;
    }
    .filter-chip [data-lucide] { width: 1rem; height: 1rem; }
    .filter-chip:hover:not([disabled]) { border-color: var(--border-strong); }
    .filter-chip[disabled] { opacity: 0.6; cursor: not-allowed; }
    .filter-chip.is-active {
      background: var(--primary);
      color: var(--on-primary);
      border-color: var(--primary);
    }
    .filter-chip--select { background: var(--bg-card); }

    .type-tabs { display: flex; gap: 0.4rem; flex-wrap: wrap; }
    .type-tab {
      display: inline-flex; align-items: center; gap: 0.45rem;
      padding: 0.55rem 1rem;
      background: transparent;
      border: 1px solid var(--border);
      border-radius: var(--radius-pill);
      font: inherit; font-size: 0.88rem; font-weight: 500;
      color: var(--text);
      cursor: pointer;
      transition: all 0.15s;
    }
    .type-tab [data-lucide] { width: 1rem; height: 1rem; }
    .type-tab:hover { background: var(--bg-base); border-color: var(--border-strong); }
    .type-tab.is-active {
      background: var(--urgent);
      border-color: var(--urgent);
      color: #fff;
    }
    .type-tab__count {
      font-size: 0.78rem;
      font-weight: 600;
      padding: 1px 7px;
      border-radius: var(--radius-pill);
      background: rgba(0,0,0,0.06);
    }
    .type-tab.is-active .type-tab__count { background: rgba(255,255,255,0.18); }
    .toolbar__meta {
      display: flex; justify-content: space-between; align-items: center;
      margin-top: 0.65rem; padding-top: 0.65rem;
      border-top: 1px dashed var(--border);
      font-size: 0.85rem; color: var(--text-muted);
    }
    .toolbar__sort { display: inline-flex; align-items: center; gap: 0.5rem; }

    /* ===== Urgent grid (3 cols, featured spans 2) ===== */
    .urgent-grid {
      display: grid;
      gap: 1rem;
    }
    .urgent-grid--full {
      grid-template-columns: repeat(3, 1fr);
      grid-template-rows: auto;
    }
    .urgent-grid--full .urgent-card--featured {
      grid-column: span 2;
      grid-row: span 1;
    }
    .urgent-card {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-left: 3px solid var(--urgent);
      border-radius: var(--radius-md);
      padding: 1.25rem 1.4rem;
      color: inherit; text-decoration: none;
      display: flex; flex-direction: column; gap: 0.5rem;
      transition: transform 0.2s, border-color 0.2s, box-shadow 0.2s;
    }
    .urgent-card:hover {
      transform: translateY(-2px);
      border-color: var(--urgent);
      box-shadow: var(--shadow-md);
      color: inherit;
    }
    .urgent-card--featured {
      background: var(--urgent-soft-bg);
      border: 1px solid var(--urgent-soft-border);
      border-left: 3px solid var(--urgent);
      padding: 1.75rem;
    }
    .urgent-card__head {
      display: flex; align-items: center; gap: 0.6rem;
      flex-wrap: wrap;
    }
    .urgent-badge {
      display: inline-flex; align-items: center; gap: 0.3rem;
      padding: 0.28rem 0.65rem;
      background: #fff;
      color: var(--urgent);
      border: 1px solid var(--urgent-soft-border);
      border-radius: var(--radius-pill);
      font-size: 0.72rem; font-weight: 600;
    }
    .urgent-badge [data-lucide] { width: 0.9rem; height: 0.9rem; }
    .urgent-time {
      font-size: 0.74rem; color: var(--text-muted);
      display: inline-flex; align-items: center; gap: 0.25rem;
    }
    .urgent-time [data-lucide] { width: 0.9rem; height: 0.9rem; }
    .urgent-card h3 {
      font-size: 1rem; letter-spacing: -0.015em;
      margin: 0;
    }
    .urgent-card--featured h3 { font-size: 1.4rem; }
    .urgent-card p {
      margin: 0;
      color: var(--text-muted);
      font-size: 0.88rem;
      line-height: 1.5;
    }
    .urgent-card__footer {
      margin-top: auto;
      display: flex; align-items: center; justify-content: space-between;
      padding-top: 0.4rem;
      font-size: 0.82rem;
      color: var(--text-muted);
    }
    .urgent-card__cta {
      color: var(--urgent); font-weight: 600;
      display: inline-flex; align-items: center; gap: 0.3rem;
    }
    .urgent-card__cta [data-lucide],
    .urgent-card__loc [data-lucide] { width: 0.95rem; height: 0.95rem; }
    .urgent-card__loc {
      display: inline-flex; align-items: center; gap: 0.3rem;
    }

    /* ===== Pagination ===== */
    .pagination {
      margin-top: 2.5rem;
      display: flex; align-items: center; justify-content: space-between;
      gap: 1rem; flex-wrap: wrap;
    }
    .page-btn {
      display: inline-flex; align-items: center; gap: 0.4rem;
      padding: 0.55rem 1rem;
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      font: inherit; font-size: 0.9rem; font-weight: 500;
      color: var(--text);
      cursor: pointer;
      transition: all 0.15s;
    }
    .page-btn [data-lucide] { width: 1rem; height: 1rem; }
    .page-btn:hover:not(.is-disabled):not(:disabled) {
      border-color: var(--urgent);
      color: var(--urgent);
    }
    .page-btn.is-disabled,
    .page-btn:disabled { opacity: 0.4; cursor: not-allowed; }
    .page-numbers { display: inline-flex; align-items: center; gap: 0.3rem; }
    .page-num {
      min-width: 36px; height: 36px;
      border-radius: var(--radius-sm);
      background: transparent;
      border: 1px solid transparent;
      font: inherit; font-size: 0.9rem; font-weight: 500;
      color: var(--text);
      cursor: pointer;
    }
    .page-num:hover { background: var(--bg-card); }
    .page-num.is-active {
      background: var(--urgent);
      color: #fff;
    }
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
    .help-strip--urgent {
      background: var(--bg-deep);
      color: #FBF6EE;
      border-color: transparent;
    }
    .help-strip--urgent h2 { color: #fff; }
    .help-strip--urgent p { color: #C9BCAE; }

    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem;
      padding: 0.75rem 1.35rem;
      background: var(--primary);
      color: var(--on-primary);
      border: none;
      border-radius: var(--radius-sm);
      font: inherit; font-size: 0.95rem; font-weight: 600;
      cursor: pointer;
      text-decoration: none;
      transition: background 0.15s, transform 0.15s;
    }
    .btn [data-lucide] { width: 1.05rem; height: 1.05rem; }
    .btn:hover { background: var(--primary-hover); color: var(--on-primary); }
    .btn--ondark {
      background: var(--urgent);
      color: #fff;
    }
    .btn--ondark:hover { background: var(--urgent-hover); color: #fff; }

    .empty {
      text-align: center;
      color: var(--text-muted);
      padding: 3rem 1rem;
      font-size: 1rem;
    }

    /* ===== Responsive ===== */
    @media (max-width: 980px) {
      .urgent-grid--full { grid-template-columns: 1fr; }
      .urgent-grid--full .urgent-card--featured { grid-column: auto; }
      .page-header__inner { grid-template-columns: 1fr; gap: 1.5rem; }
      .type-tabs-bar { position: static; }
    }
    @media (max-width: 560px) {
      .page-header__stats { grid-template-columns: 1fr; }
    }
  `],
})
export class UrgentBoardComponent implements AfterViewInit {
  #svc = inject(UrgentService);

  #fetched = signal<UrgentCard[]>([]);
  loading = signal(true);
  error = signal(false);

  speciesFilter = signal<Species | undefined>(undefined);
  typeFilter = signal<UrgentType | undefined>(undefined);
  page = signal(1);
  #loadSub?: Subscription;

  readonly meta = TYPE_META;
  readonly typeOrder = TYPE_ORDER;
  readonly speciesOptions: { label: string; value: Species | undefined }[] = [
    { label: 'Svi', value: undefined },
    { label: 'Psi', value: 'dog' },
    { label: 'Mačke', value: 'cat' },
  ];

  constructor() {
    inject(DestroyRef).onDestroy(() => this.#loadSub?.unsubscribe());
    // Refetch whenever species changes.
    effect(() => {
      this.speciesFilter();
      this.load();
    });
    // Re-render Lucide whenever filters/page change.
    effect(() => {
      this.paged();
      setTimeout(() => createIcons({ icons }), 0);
    });
  }

  ngAfterViewInit(): void {
    setTimeout(() => createIcons({ icons }), 0);
  }

  filtered = computed(() => {
    let list = this.#fetched();
    const sp = this.speciesFilter();
    if (sp) list = list.filter(u => !u.species || u.species === sp);
    const t = this.typeFilter();
    if (t) list = list.filter(u => u.type === t);
    return list;
  });

  totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE)));

  paged = computed(() => {
    const start = (this.page() - 1) * PAGE_SIZE;
    return this.filtered().slice(start, start + PAGE_SIZE);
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

  totalCount = computed(() => this.#fetched().length);
  allTypeCount = computed(() => {
    const sp = this.speciesFilter();
    if (!sp) return this.#fetched().length;
    return this.#fetched().filter(u => !u.species || u.species === sp).length;
  });

  countOfType(t: UrgentType): number {
    const sp = this.speciesFilter();
    return this.#fetched().filter(u => u.type === t && (!sp || !u.species || u.species === sp)).length;
  }

  pagedRangeLabel = computed(() => {
    const total = this.filtered().length;
    if (total === 0) return '';
    const start = (this.page() - 1) * PAGE_SIZE + 1;
    const end = Math.min(this.page() * PAGE_SIZE, total);
    return ` · prikazano ${start}–${end}`;
  });

  setSpecies(s: Species | undefined): void {
    this.speciesFilter.set(s);
    this.page.set(1);
  }

  resetFilters(): void {
    this.speciesFilter.set(undefined);
    this.typeFilter.set(undefined);
    this.page.set(1);
  }

  setType(t: UrgentType | undefined): void {
    this.typeFilter.set(t);
    this.page.set(1);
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
    this.#loadSub?.unsubscribe();
    this.#loadSub = this.#svc.list({ species: this.speciesFilter() }).subscribe({
      next: (rows) => {
        const cards = rows
          .filter(r => ALLOWED_TYPES.has(r.type))
          .map((r, i) => this.#toCard(r, i));
        this.#fetched.set(cards);
        this.loading.set(false);
        this.page.set(1);
      },
      error: () => {
        this.#fetched.set([]);
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  #toCard(r: UrgentRequest, index: number): UrgentCard {
    const m = TYPE_META[r.type];
    return {
      id: r.id,
      type: r.type,
      badge: m.label,
      badgeIcon: m.icon,
      ctaLabel: m.ctaLabel,
      time: relativeTime(r.created_at),
      title: r.title,
      description: r.description,
      city: r.city,
      species: r.species,
      featured: index === 0,
      photoUrl: resolvePhotoUrl(r.photos?.[0]?.url),
    };
  }
}
