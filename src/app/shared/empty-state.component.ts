import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconComponent, IconName } from './icon.component';

/** Shown instead of a list when there is nothing (yet). Actions go in the content slot. */
@Component({
  selector: 'app-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <span class="icon"><app-icon [name]="icon()" [size]="26" /></span>
    <strong class="title">{{ title() }}</strong>
    @if (text()) {
      <p class="text">{{ text() }}</p>
    }
    <div class="actions"><ng-content /></div>
  `,
  styles: [`
    :host {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      padding: 48px 24px;
      text-align: center;
      background: var(--bg-card);
      border: 1px dashed var(--border-strong);
      border-radius: var(--radius-lg);
    }
    .icon {
      width: 56px;
      height: 56px;
      border-radius: 999px;
      background: var(--primary-soft-bg);
      color: #92400E;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .title { font-size: 18px; }
    .text { margin: 0; max-width: 420px; color: var(--text-muted); font-size: 15px; line-height: 1.55; }
    .actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 6px; }
    .actions:empty { display: none; }
  `],
})
export class EmptyStateComponent {
  readonly icon = input<IconName>('paw');
  readonly title = input.required<string>();
  readonly text = input<string>('');
}
