import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { createIcons, icons } from 'lucide';
import { AdoptionService } from '../../core/services/adoption.service';
import { AdoptionListing } from '../../core/models/api.models';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-adoption-detail',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <a routerLink="/udomi" class="back"><i data-lucide="arrow-left" class="icon"></i> Nazad na oglase</a>

      @if (loading()) { <p>Učitavanje…</p> }
      @else if (!listing()) { <p class="empty">Oglas nije pronađen.</p> }
      @else if (listing(); as l) {
        <article class="detail">
          @if (l.pet?.photos?.[0]) {
            <img [src]="photoUrl(l.pet!.photos[0].url)" [alt]="l.pet!.name" class="hero" />
          } @else {
            <div class="placeholder"><i data-lucide="paw-print" class="placeholder-icon"></i></div>
          }

          <div class="body">
            <h1>{{ l.pet?.name }}</h1>
            <p class="meta">
              {{ l.pet?.species === 'dog' ? 'Pas' : 'Mačka' }} · {{ l.city }}
              @if (l.pet?.sex) { · {{ l.pet?.sex === 'male' ? 'mužjak' : 'ženka' }} }
              @if (l.pet?.age_years != null) { · {{ l.pet?.age_years }} god. }
            </p>

            @if (l.pet?.description) {
              <p class="desc">{{ l.pet?.description }}</p>
            }

            <ul class="facts">
              @if (l.pet?.breed) { <li><strong>Rasa:</strong> {{ l.pet?.breed }}</li> }
              @if (l.pet?.size) { <li><strong>Veličina:</strong> {{ sizeLabel(l.pet!.size!) }}</li> }
              <li><strong>Vakcinisan:</strong> {{ l.pet?.vaccinated ? 'da' : 'ne' }}</li>
              <li><strong>Kastriran/sterilisan:</strong> {{ l.pet?.neutered ? 'da' : 'ne' }}</li>
            </ul>
          </div>
        </article>

        @if (l.owner; as o) {
          <aside class="contact">
            <h2><i data-lucide="user" class="icon"></i> Kontakt</h2>
            <p class="owner-name">{{ o.full_name || 'Vlasnik' }}</p>
            @if (o.city) { <p class="meta">{{ o.city }}</p> }
            @if (o.phone) {
              <a [href]="'tel:' + o.phone" class="btn-primary">
                <i data-lucide="phone" class="icon"></i> {{ o.phone }}
              </a>
            }
            @if (o.email) {
              <a [href]="'mailto:' + o.email" class="btn-secondary">
                <i data-lucide="mail" class="icon"></i> {{ o.email }}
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
    .placeholder { width: 100%; height: 260px; display: flex; align-items: center; justify-content: center; background: var(--color-surface); color: var(--color-text-muted); }
    .placeholder-icon { width: 3rem; height: 3rem; }
    .body { padding: 1.5rem 1.75rem 2rem; }
    .body h1 { margin: 0 0 0.35rem; font-family: var(--font-display); }
    .meta { margin: 0 0 1rem; color: var(--color-text-muted); }
    .desc { margin: 0 0 1rem; line-height: 1.55; }
    .facts { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 0.5rem 1rem; }
    .facts li { font-size: 0.9rem; color: var(--color-text-muted); }
    .facts strong { color: var(--color-text); }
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
export class AdoptionDetailComponent {
  private route = inject(ActivatedRoute);
  private svc = inject(AdoptionService);

  listing = signal<AdoptionListing | null>(null);
  loading = signal(true);

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) { this.loading.set(false); return; }
    this.svc.get(id).subscribe({
      next: (l) => {
        this.listing.set(l);
        this.loading.set(false);
        setTimeout(() => createIcons({ icons }), 0);
      },
      error: () => this.loading.set(false),
    });
  }

  photoUrl(url: string): string {
    return url.startsWith('http') ? url : `${environment.apiUrl}${url}`;
  }

  sizeLabel(s: 'small' | 'medium' | 'large'): string {
    return s === 'small' ? 'mala' : s === 'medium' ? 'srednja' : 'velika';
  }
}
