import { Component, computed, input, linkedSignal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { IconComponent } from './icon.component';

/** A post's photos: one large photo and, when there are several, thumbnails to switch between them. */
@Component({
  selector: 'app-photo-gallery',
  imports: [NgOptimizedImage, IconComponent],
  template: `
    @if (main(); as src) {
      <div class="photo">
        <img [ngSrc]="src" fill priority [alt]="alt()" />
      </div>
    } @else {
      <div class="photo placeholder"><app-icon name="paw" [size]="56" /></div>
    }
    @if (photos().length > 1) {
      <div class="thumbs" role="group" aria-label="Fotografije">
        @for (src of photos(); track src; let i = $index) {
          <button type="button" class="thumb" [attr.aria-pressed]="selected() === i"
                  [attr.aria-label]="'Prikaži fotografiju ' + (i + 1)" (click)="selected.set(i)">
            <img [ngSrc]="src" fill alt="" />
          </button>
        }
      </div>
    }
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: 12px; }
    .photo {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 10;
      overflow: hidden;
      border-radius: var(--radius-lg);
      background: var(--bg-subtle);
    }
    .photo img { object-fit: cover; }
    .placeholder { display: flex; align-items: center; justify-content: center; color: var(--border-strong); }
    .thumbs { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; }
    .thumb {
      position: relative;
      padding: 0;
      border: 2px solid transparent;
      border-radius: 12px;
      overflow: hidden;
      aspect-ratio: 1 / 1;
      cursor: pointer;
      background: var(--bg-subtle);
    }
    .thumb[aria-pressed="true"] { border-color: var(--primary); }
    .thumb img { object-fit: cover; }
    @media (max-width: 900px) {
      .photo { border-radius: 0; aspect-ratio: 4 / 3; }
      .thumbs { padding: 0 20px; grid-template-columns: repeat(5, minmax(0, 1fr)); }
    }
  `],
})
export class PhotoGalleryComponent {
  /** Full photo URLs, cover first. */
  readonly photos = input.required<string[]>();
  /** Alt text for the large photo. */
  readonly alt = input.required<string>();

  /**
   * Back to the cover whenever a different set of photos arrives. Keyed on the URLs rather than the
   * array, which parents rebuild on every change to the post (e.g. a status update).
   */
  private readonly photosKey = computed(() => this.photos().join('\n'));
  protected readonly selected = linkedSignal({ source: this.photosKey, computation: () => 0 });
  protected readonly main = computed(() => this.photos()[this.selected()] ?? this.photos()[0]);
}
