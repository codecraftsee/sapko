import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from './icon.component';
import { ListingCardData } from './listing';

@Component({
  selector: 'app-listing-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent],
  template: `
    @let l = listing();
    <a class="card" [routerLink]="l.link">
      <div class="photo">
        @if (l.photoUrl) {
          <img [src]="l.photoUrl" [alt]="l.title" loading="lazy" />
        } @else {
          <app-icon name="paw" [size]="36" />
        }
      </div>
      <div class="body">
        <span class="ui-badge" [class]="'ui-badge ui-badge--' + l.kind">{{ l.badge }}</span>
        <strong class="title">{{ l.title }}</strong>
        <span class="meta">{{ l.meta }}</span>
      </div>
    </a>
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .card {
      display: flex;
      flex-direction: column;
      height: 100%;
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      overflow: hidden;
      color: var(--text);
      text-decoration: none;
      transition: box-shadow 0.15s, transform 0.15s;
    }
    .card:hover { color: var(--text); box-shadow: var(--shadow-lg); transform: translateY(-2px); }
    .photo {
      aspect-ratio: 4 / 3;
      background: var(--bg-subtle);
      color: var(--border-strong);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .photo img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .body { padding: 16px; display: flex; flex-direction: column; gap: 8px; align-items: flex-start; }
    .title { font-size: 18px; line-height: 1.3; overflow-wrap: anywhere; }
    .meta { font-size: 14px; color: var(--text-muted); }
    @media (max-width: 640px) {
      .body { padding: 12px; gap: 6px; }
      .title { font-size: 15px; }
      .meta { font-size: 12px; }
    }
  `],
})
export class ListingCardComponent {
  readonly listing = input.required<ListingCardData>();
}
