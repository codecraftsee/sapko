import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { IconComponent } from './icon.component';

/** Shares the current page: the phone's share sheet when there is one, otherwise copies the link. */
@Component({
  selector: 'app-share-button',
  imports: [IconComponent],
  template: `
    <button type="button" (click)="share()">
      <app-icon name="share" [size]="18" />{{ copied() ? 'Link je kopiran' : label() }}
    </button>
    <span class="ui-visually-hidden" aria-live="polite">{{ copied() ? 'Link je kopiran' : '' }}</span>
  `,
  styles: [`
    :host { align-self: flex-start; }
    button {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 44px;
      padding: 0;
      border: 0;
      background: none;
      color: var(--primary);
      font: 600 14px var(--font-body);
      cursor: pointer;
    }
  `],
})
export class ShareButtonComponent {
  /** Title for the share sheet. */
  readonly shareTitle = input.required<string>();
  /** Button text, e.g. 'Podeli poziv' for an urgent request. */
  readonly label = input('Podeli oglas');

  protected readonly copied = signal(false);
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected async share(): Promise<void> {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: this.shareTitle(), url });
      } else {
        await navigator.clipboard.writeText(url);
        this.copied.set(true);
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.copied.set(false), 2500);
      }
    } catch {
      // The person closed the share sheet; nothing to do.
    }
  }
}
