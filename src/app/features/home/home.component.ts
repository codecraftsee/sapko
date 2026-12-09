import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeService } from '../../core/services/theme.service';
import { AdoptionService } from '../../core/services/adoption.service';
import { UrgentService } from '../../core/services/urgent.service';
import { AdoptionListing, UrgentRequest, UrgentType } from '../../core/models/api.models';

const URGENT_META: Record<UrgentType, { icon: string; label: string }> = {
  blood: { icon: 'bloodtype', label: 'Krv' },
  food_donation: { icon: 'restaurant', label: 'Hrana' },
  lost_pet: { icon: 'search', label: 'Izgubljeni' },
  injured_stray: { icon: 'medical_services', label: 'Povređeni' },
  medical_fundraising: { icon: 'vaccines', label: 'Lečenje' },
  other: { icon: 'help', label: 'Ostalo' },
};

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  template: `
    <section class="hero">
      <span class="eyebrow">
        <span class="icon icon--sm icon--filled">volunteer_activism</span>
        Dobrodošli
      </span>
      <h1>
        @if (hasSelected()) {
          @if (theme.theme() === 'dog') { Tim psi — dobrodošli u Šapko }
          @else { Tim mačke — dobrodošli u Šapko }
        } @else {
          Izaberite svoj tim
        }
      </h1>
      <p class="lead">
        @if (hasSelected()) {
          Tapnite podčvor da otvorite sekciju.
        } @else {
          Šapko povezuje ljude koji žele da pomognu psima i mačkama.
          Izaberite vrstu koja vas danas zanima.
        }
      </p>

      <div
        class="constellation"
        [class.is-focused]="hasSelected()"
        role="group"
        aria-label="Izbor vrste"
      >
        <svg class="constellation__svg" viewBox="-240 -200 480 400" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          <line
            class="constellation__line"
            [class.is-active]="theme.theme() === 'dog' && hasSelected()"
            x1="0" y1="0" x2="-150" y2="0"
          ></line>
          <line
            class="constellation__line"
            [class.is-active]="theme.theme() === 'cat' && hasSelected()"
            x1="0" y1="0" x2="150" y2="0"
          ></line>
        </svg>

        @if (hasSelected()) {
          <button
            type="button"
            class="constellation__center is-big"
            (click)="clear()"
            [attr.aria-label]="'Zatvori ' + (theme.theme() === 'dog' ? 'Psi' : 'Mačke')">
            <span class="icon icon--xl icon--filled">
              {{ theme.theme() === 'dog' ? 'pets' : 'cruelty_free' }}
            </span>
            <span class="center-label">
              {{ theme.theme() === 'dog' ? 'Psi' : 'Mačke' }}
            </span>
            <span class="constellation__close" aria-hidden="true">
              <span class="icon icon--sm">close</span>
            </span>
          </button>
        } @else {
          <div class="constellation__center" aria-hidden="true">
            <span class="icon icon--xl icon--filled">pets</span>
            <span class="center-label">Šapko</span>
          </div>
        }

        <button
          type="button"
          class="hex-node"
          [class.is-active]="hasSelected() && theme.theme() === 'dog'"
          [style.--x.px]="-150"
          [style.--y.px]="0"
          (click)="select('dog')"
          [attr.aria-pressed]="hasSelected() && theme.theme() === 'dog'"
          aria-label="Psi">
          <span class="icon icon--filled">pets</span>
          <span>Psi</span>
        </button>
        <button
          type="button"
          class="hex-node"
          [class.is-active]="hasSelected() && theme.theme() === 'cat'"
          [style.--x.px]="150"
          [style.--y.px]="0"
          (click)="select('cat')"
          [attr.aria-pressed]="hasSelected() && theme.theme() === 'cat'"
          aria-label="Mačke">
          <span class="icon icon--filled">cruelty_free</span>
          <span>Mačke</span>
        </button>

        <a
          routerLink="/udomi"
          class="sub-orb"
          [class.is-visible]="hasSelected()"
          [style.--sx.px]="-150"
          [style.--sy.px]="-130"
          aria-label="Udomi">
          <span class="icon icon--filled">home</span>
          <span>Udomi</span>
        </a>
        <a
          routerLink="/urgentno"
          class="sub-orb sub-orb--urgent"
          [class.is-visible]="hasSelected()"
          [style.--sx.px]="0"
          [style.--sy.px]="-160"
          aria-label="Hitno">
          <span class="icon icon--filled">emergency</span>
          <span>Hitno</span>
        </a>
        <a
          routerLink="/donori"
          class="sub-orb"
          [class.is-visible]="hasSelected()"
          [style.--sx.px]="150"
          [style.--sy.px]="-130"
          aria-label="Donori">
          <span class="icon icon--filled">bloodtype</span>
          <span>Donori</span>
        </a>
      </div>
    </section>

    @if (hasSelected()) {
      <section class="below">
        <section class="featured">
          <div class="section-head">
            <h2>
              @if (theme.theme() === 'dog') { Udomi psa } @else { Udomi mačku }
            </h2>
            <a routerLink="/udomi">Sve oglase <span class="icon icon--sm">arrow_forward</span></a>
          </div>

          @if (featuredLoading()) {
            <p class="muted">Učitavanje…</p>
          } @else if (featured().length === 0) {
            <p class="muted empty">Nema aktuelnih oglasa za ovu vrstu.</p>
          } @else {
            <div class="pet-strip">
              @for (l of featured(); track l.id) {
                <a [routerLink]="['/udomi', l.id]" class="pet-card">
                  @if (l.pet?.photos?.[0]) {
                    <img [src]="l.pet!.photos[0].url" [alt]="l.pet!.name" />
                  } @else {
                    <div class="pet-card__placeholder">
                      <span class="icon icon--xl icon--filled">pets</span>
                    </div>
                  }
                  <div class="pet-card__body">
                    <h3>{{ l.pet?.name }}</h3>
                    <p>{{ l.city }}</p>
                  </div>
                </a>
              }
            </div>
          }
        </section>

        <aside class="spotlight">
          <div class="section-head">
            <h2>Hitno</h2>
            <a routerLink="/urgentno">Sve <span class="icon icon--sm">arrow_forward</span></a>
          </div>
          @if (spotlightLoading()) {
            <p class="muted">Učitavanje…</p>
          } @else if (spotlight(); as u) {
            <a [routerLink]="['/urgentno', u.id]" class="urgent-card">
              <span class="urgent-badge">
                <span class="icon icon--sm">{{ urgentMeta[u.type].icon }}</span>
                {{ urgentMeta[u.type].label }}
              </span>
              <h3>{{ u.title }}</h3>
              <p>{{ u.description }}</p>
              <span class="urgent-card__cta">
                Otvori oglas <span class="icon icon--sm">arrow_forward</span>
              </span>
            </a>
          } @else {
            <p class="muted empty">Nema aktivnih hitnih zahteva.</p>
          }
        </aside>
      </section>
    }
  `,
  styles: [`
    :host { display: block; max-width: 1100px; margin: 0 auto; padding: 2rem; }

    /* ---------------- Hero ---------------- */
    .hero {
      position: relative;
      padding: 3rem 1rem 2rem;
      text-align: center;
      overflow: hidden;
      border-radius: var(--radius-lg);
      background:
        radial-gradient(circle at 20% 0%, var(--primary-soft-bg) 0%, transparent 55%),
        radial-gradient(circle at 100% 100%, var(--primary-soft-bg) 0%, transparent 50%);
      margin-bottom: 2.5rem;
      transition: background 0.6s ease;
    }
    .eyebrow { margin-bottom: 1rem; }
    .hero h1 {
      font-size: clamp(1.9rem, 4.5vw, 2.75rem);
      margin: 0 0 0.85rem;
      letter-spacing: -0.03em;
    }
    .lead {
      margin: 0 auto 1.25rem;
      max-width: 560px;
      color: var(--text-muted);
      line-height: 1.55;
    }

    /* ---------------- Constellation ---------------- */
    .constellation {
      position: relative;
      width: 480px;
      max-width: 100%;
      height: 340px;
      margin: 1.5rem auto 0;
      transition: height 0.4s ease;
    }
    .constellation.is-focused {
      height: 420px;
      margin-top: 2.5rem;
    }

    .constellation__svg {
      position: absolute; inset: 0;
      width: 100%; height: 100%;
      overflow: visible;
    }
    .constellation__line {
      stroke: var(--primary-soft-border);
      stroke-width: 1.5;
      stroke-dasharray: 4 6;
      opacity: 0.7;
      transition: stroke 0.3s ease, opacity 0.3s ease;
    }
    .constellation__line.is-active {
      stroke: var(--primary);
      opacity: 1;
      stroke-dasharray: none;
      filter: drop-shadow(0 0 6px var(--primary-soft-border));
    }

    .constellation__center {
      position: absolute;
      top: 50%; left: 50%;
      transform: translate(-50%, -50%);
      width: 100px; height: 100px;
      border-radius: 50%;
      background: var(--bg-card);
      border: 2px solid var(--border);
      display: flex;
      flex-direction: column;
      align-items: center; justify-content: center;
      color: var(--primary);
      box-shadow: var(--shadow-md);
      transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
      z-index: 2;
    }
    .constellation__center.is-big {
      width: 150px; height: 150px;
      border-color: var(--primary);
      background: var(--primary-soft-bg);
      box-shadow: 0 0 0 8px var(--primary-soft-bg), var(--shadow-lg);
    }
    button.constellation__center {
      font: inherit;
      cursor: pointer;
      padding: 0;
    }
    button.constellation__center:hover .constellation__close {
      background: var(--primary);
      color: var(--on-primary);
      transform: scale(1.1);
    }
    button.constellation__center:focus-visible {
      outline: none;
      box-shadow: 0 0 0 4px var(--focus-ring), var(--shadow-lg);
    }
    .constellation__close {
      position: absolute;
      top: -6px; right: -6px;
      width: 28px; height: 28px;
      border-radius: 50%;
      background: var(--bg-card);
      color: var(--primary-hover);
      border: 1.5px solid var(--primary);
      display: inline-flex;
      align-items: center; justify-content: center;
      box-shadow: var(--shadow-sm);
      transition: background 0.2s ease, color 0.2s ease, transform 0.2s ease;
    }
    .constellation__center .center-label {
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      margin-top: 0.2rem;
      color: var(--primary-hover);
    }

    .hex-node {
      position: absolute;
      top: 50%; left: 50%;
      width: 104px; height: 96px;
      transform: translate(calc(-50% + var(--x)), calc(-50% + var(--y)));
      background: transparent;
      border: none;
      cursor: pointer;
      padding: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-direction: column;
      gap: 0.25rem;
      color: var(--primary-hover);
      font: inherit;
      font-weight: 600;
      font-size: 0.9rem;
      z-index: 1;
      transition: transform 0.3s ease, opacity 0.3s ease;
    }
    .hex-node::before {
      content: "";
      position: absolute; inset: 0;
      background: var(--primary-soft-bg);
      border: 1.5px solid var(--primary-soft-border);
      clip-path: polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0 50%);
      transition: background 0.3s ease, border-color 0.3s ease;
      z-index: -1;
    }
    .hex-node:hover {
      transform: translate(calc(-50% + var(--x)), calc(-50% + var(--y))) scale(1.08);
    }
    .hex-node:hover::before {
      background: var(--primary-soft-border);
    }
    .hex-node:focus-visible { outline: none; }
    .hex-node:focus-visible::before {
      box-shadow: 0 0 0 3px var(--focus-ring);
    }
    .hex-node .icon { font-size: 1.6rem; }
    .hex-node.is-active { color: var(--on-primary); }
    .hex-node.is-active::before {
      background: var(--primary);
      border-color: var(--primary);
    }
    .constellation.is-focused .hex-node:not(.is-active) {
      opacity: 0.45;
    }
    .constellation.is-focused .hex-node:not(.is-active):hover {
      opacity: 1;
    }

    .sub-orb {
      position: absolute;
      top: 50%; left: 50%;
      width: 78px; height: 78px;
      border-radius: 50%;
      background: var(--bg-card);
      border: 1.5px solid var(--primary-soft-border);
      color: var(--primary);
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.1rem;
      font-size: 0.72rem;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      opacity: 0;
      transform: translate(-50%, -50%) scale(0.4);
      transition: opacity 0.35s ease, transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1), background 0.2s ease, border-color 0.2s ease;
      box-shadow: var(--shadow-sm);
      z-index: 3;
    }
    .sub-orb.is-visible {
      opacity: 1;
      transform: translate(calc(-50% + var(--sx)), calc(-50% + var(--sy))) scale(1);
    }
    .sub-orb:hover {
      border-color: var(--primary);
      background: var(--primary-soft-bg);
      color: var(--primary-hover);
    }
    .sub-orb .icon { font-size: 1.2rem; }
    .sub-orb--urgent { border-color: var(--urgent-soft-border); color: var(--urgent); }
    .sub-orb--urgent:hover {
      border-color: var(--urgent);
      background: var(--urgent-soft-bg);
      color: var(--urgent-hover);
    }

    /* ---------------- Below hero ---------------- */
    .below {
      display: grid;
      grid-template-columns: 2fr 1fr;
      gap: 1.5rem;
    }
    @media (max-width: 860px) {
      .below { grid-template-columns: 1fr; }
    }

    .section-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      margin-bottom: 0.85rem;
      gap: 1rem;
    }
    .section-head h2 {
      margin: 0;
      font-size: 1.25rem;
      letter-spacing: -0.01em;
    }
    .section-head a {
      color: var(--primary);
      text-decoration: none;
      font-weight: 600;
      font-size: 0.85rem;
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      white-space: nowrap;
    }

    .pet-strip {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 0.9rem;
    }
    @media (max-width: 720px) {
      .pet-strip { grid-template-columns: repeat(2, 1fr); }
    }
    .pet-card {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      overflow: hidden;
      box-shadow: var(--shadow-sm);
      text-decoration: none;
      color: inherit;
      transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
    }
    .pet-card:hover {
      transform: translateY(-2px);
      border-color: var(--primary-soft-border);
      box-shadow: var(--shadow-md);
    }
    .pet-card img {
      width: 100%; height: 120px; object-fit: cover; display: block;
    }
    .pet-card__placeholder {
      height: 120px;
      background: var(--primary-soft-bg);
      color: var(--primary);
      display: flex; align-items: center; justify-content: center;
    }
    .pet-card__body { padding: 0.7rem 0.85rem 0.85rem; }
    .pet-card__body h3 {
      margin: 0 0 0.2rem;
      font-size: 0.92rem;
    }
    .pet-card__body p {
      margin: 0;
      font-size: 0.78rem;
      color: var(--text-muted);
    }

    .urgent-card {
      display: block;
      text-decoration: none;
      color: inherit;
      background: var(--urgent-soft-bg);
      border: 1px solid var(--urgent-soft-border);
      border-radius: var(--radius-md);
      padding: 1.1rem 1.25rem;
      transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .urgent-card:hover {
      transform: translateY(-2px);
      border-color: var(--urgent);
      box-shadow: var(--shadow-md);
    }
    .urgent-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      padding: 0.3rem 0.7rem;
      background: #fff;
      color: var(--urgent);
      border-radius: var(--radius-pill);
      font-size: 0.75rem;
      font-weight: 600;
      margin-bottom: 0.6rem;
    }
    .urgent-card h3 {
      font-size: 1rem;
      margin: 0 0 0.3rem;
      letter-spacing: -0.01em;
    }
    .urgent-card p {
      font-size: 0.85rem;
      color: var(--text-muted);
      line-height: 1.45;
      margin: 0 0 0.75rem;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .urgent-card__cta {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      font-weight: 600;
      font-size: 0.88rem;
      color: var(--urgent);
    }
    .empty { padding: 2rem 0; text-align: center; }
  `],
})
export class HomeComponent {
  theme = inject(ThemeService);
  private adoption = inject(AdoptionService);
  private urgent = inject(UrgentService);

  readonly urgentMeta = URGENT_META;

  // Local collapse override: lets the user reopen the picker
  // without wiping the persisted theme choice.
  private collapsed = signal(false);
  hasSelected = computed(() => this.theme.hasChosen() && !this.collapsed());

  featured = signal<AdoptionListing[]>([]);
  featuredLoading = signal(false);

  spotlight = signal<UrgentRequest | null>(null);
  spotlightLoading = signal(false);

  constructor() {
    effect(() => {
      if (!this.theme.hasChosen()) return;
      const species = this.theme.species();

      this.featuredLoading.set(true);
      this.adoption.list({ species }).subscribe({
        next: (res) => {
          this.featured.set(res.slice(0, 4));
          this.featuredLoading.set(false);
        },
        error: () => this.featuredLoading.set(false),
      });

      this.spotlightLoading.set(true);
      this.urgent.list({}).subscribe({
        next: (res) => {
          const match = res.find(r => !r.species || r.species === species) ?? null;
          this.spotlight.set(match);
          this.spotlightLoading.set(false);
        },
        error: () => this.spotlightLoading.set(false),
      });
    });
  }

  select(theme: 'dog' | 'cat') {
    this.theme.set(theme);
    this.collapsed.set(false);
  }

  clear() {
    this.collapsed.set(true);
  }
}
