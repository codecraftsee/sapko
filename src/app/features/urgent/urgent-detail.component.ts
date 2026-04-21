import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { createIcons, icons } from 'lucide';
import { UrgentService } from '../../core/services/urgent.service';
import { UrgentRequest, UrgentType } from '../../core/models/api.models';
import { environment } from '../../../environments/environment';

const TYPE_LABELS: Record<UrgentType, string> = {
  blood: 'Krv',
  food_donation: 'Hrana',
  lost_pet: 'Izgubljeni',
  injured_stray: 'Povređeni',
  medical_fundraising: 'Lečenje',
  other: 'Ostalo',
};

@Component({
  selector: 'app-urgent-detail',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <a routerLink="/urgentno" class="back"><i data-lucide="arrow-left" class="icon"></i> Nazad na oglase</a>

      @if (loading()) { <p>Učitavanje…</p> }
      @else if (!request()) { <p class="empty">Oglas nije pronađen.</p> }
      @else if (request(); as r) {
        <article class="detail">
          @if (r.photos[0]) {
            <img [src]="photoUrl(r.photos[0].url)" [alt]="r.title" class="hero" />
          }
          <div class="body">
            <span class="badge">{{ labels[r.type] }}</span>
            <h1>{{ r.title }}</h1>
            <p class="meta">{{ r.city }} · {{ formatDate(r.created_at) }}</p>
            <p class="desc">{{ r.description }}</p>

            @if (r.deadline) {
              <p class="deadline"><strong>Rok:</strong> {{ formatDate(r.deadline) }}</p>
            }
          </div>
        </article>

        @if (contactName(r) || contactPhone(r) || r.author?.email) {
          <aside class="contact">
            <h2><i data-lucide="phone" class="icon"></i> Kontakt</h2>
            @if (contactName(r); as n) { <p class="owner-name">{{ n }}</p> }
            @if (r.author?.city; as c) { <p class="meta">{{ c }}</p> }
            @if (contactPhone(r); as p) {
              <a [href]="'tel:' + p" class="btn-primary">
                <i data-lucide="phone" class="icon"></i> {{ p }}
              </a>
            }
            @if (r.author?.email; as e) {
              <a [href]="'mailto:' + e" class="btn-secondary">
                <i data-lucide="mail" class="icon"></i> {{ e }}
              </a>
            }
          </aside>
        }
      }
    </div>
  `,
  styles: [`
    :host { display: block; max-width: 900px; margin: 0 auto; padding: 2rem; }
    .back { display: inline-flex; align-items: center; gap: 0.35rem; color: var(--color-text-muted); text-decoration: none; font-size: 0.9rem; margin-bottom: 1rem; }
    .back:hover { color: var(--color-primary); }
    .icon { width: 1rem; height: 1rem; }
    .detail { background: var(--color-surface-alt); border: 1px solid var(--color-border); border-radius: var(--radius-card); overflow: hidden; box-shadow: var(--shadow-card); }
    .hero { width: 100%; max-height: 420px; object-fit: cover; display: block; }
    .body { padding: 1.5rem 1.75rem 2rem; }
    .badge { display: inline-block; background: var(--color-primary); color: white; border-radius: 20px; padding: 0.25rem 0.75rem; font-size: 0.8rem; font-weight: 600; margin-bottom: 0.5rem; }
    .body h1 { margin: 0 0 0.35rem; font-family: var(--font-display); }
    .meta { margin: 0 0 1rem; color: var(--color-text-muted); }
    .desc { margin: 0 0 1rem; line-height: 1.55; white-space: pre-wrap; }
    .deadline { margin: 0; font-size: 0.95rem; }
    .contact { margin-top: 1.5rem; padding: 1.5rem; background: var(--color-surface-alt); border: 1px solid var(--color-border); border-radius: var(--radius-card); box-shadow: var(--shadow-card); display: flex; flex-direction: column; gap: 0.6rem; }
    .contact h2 { display: flex; align-items: center; gap: 0.4rem; margin: 0 0 0.25rem; font-family: var(--font-display); font-size: 1.1rem; }
    .owner-name { margin: 0; font-weight: 600; }
    .btn-primary, .btn-secondary { display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.6rem 1rem; border-radius: var(--radius-card); text-decoration: none; font-weight: 600; width: fit-content; }
    .btn-primary { background: linear-gradient(135deg, var(--color-primary), var(--color-primary-light)); color: white; }
    .btn-primary:hover { transform: translateY(-1px); box-shadow: 0 4px 12px color-mix(in srgb, var(--color-primary) 35%, transparent); color: white; }
    .btn-secondary { background: var(--color-surface); color: var(--color-text); border: 1px solid var(--color-border); }
    .btn-secondary:hover { border-color: var(--color-primary); color: var(--color-primary); }
    .empty { text-align: center; color: var(--color-text-muted); padding: 3rem; }
  `],
})
export class UrgentDetailComponent {
  private route = inject(ActivatedRoute);
  private svc = inject(UrgentService);

  readonly labels = TYPE_LABELS;

  request = signal<UrgentRequest | null>(null);
  loading = signal(true);

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) { this.loading.set(false); return; }
    this.svc.get(id).subscribe({
      next: (r) => {
        this.request.set(r);
        this.loading.set(false);
        setTimeout(() => createIcons({ icons }), 0);
      },
      error: () => this.loading.set(false),
    });
  }

  photoUrl(url: string): string {
    return url.startsWith('http') ? url : `${environment.apiUrl}${url}`;
  }

  formatDate(iso: string) {
    return new Date(iso).toLocaleDateString('sr-RS');
  }

  contactName(r: UrgentRequest): string | undefined {
    return r.author?.full_name;
  }

  contactPhone(r: UrgentRequest): string | undefined {
    return r.contact_phone || r.author?.phone;
  }
}
