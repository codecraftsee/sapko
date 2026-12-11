import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IconComponent, IconName } from '../shared/icon.component';

interface Tab {
  path: string;
  label: string;
  icon: IconName;
  exact?: boolean;
}

/** Phone-only tab bar with the main destinations and a raised "Objavi" button in the middle. */
@Component({
  selector: 'app-bottom-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, IconComponent],
  template: `
    <nav class="bar" aria-label="Brzi meni">
      @for (tab of left; track tab.path) {
        <a [routerLink]="tab.path" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: !!tab.exact }"
           ariaCurrentWhenActive="page">
          <app-icon [name]="tab.icon" [size]="22" />{{ tab.label }}
        </a>
      }
      <a routerLink="/prijavi" routerLinkActive="active" class="post" ariaCurrentWhenActive="page">
        <span class="fab"><app-icon name="plus" [size]="24" [stroke]="2.5" /></span>Objavi
      </a>
      @for (tab of right; track tab.path) {
        <a [routerLink]="tab.path" routerLinkActive="active" ariaCurrentWhenActive="page">
          <app-icon [name]="tab.icon" [size]="22" />{{ tab.label }}
        </a>
      }
    </nav>
  `,
  styles: [`
    :host { display: none; }
    @media (max-width: 900px) {
      :host {
        display: block;
        position: fixed;
        left: 0; right: 0; bottom: 0;
        z-index: 40;
      }
    }
    .bar {
      display: flex;
      align-items: stretch;
      height: 68px;
      padding: 0 6px env(safe-area-inset-bottom);
      background: var(--bg-card);
      border-top: 1px solid var(--border);
      box-sizing: content-box;
    }
    a {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
      min-width: 0;
      color: var(--text-muted);
      font-size: 11px;
      font-weight: 600;
      text-decoration: none;
    }
    a.active { color: var(--primary); }
    .post { color: var(--text); }
    .fab {
      width: 48px; height: 48px;
      margin-top: -20px;
      border-radius: 999px;
      background: var(--primary);
      color: var(--on-primary);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 6px 16px rgba(180, 83, 9, 0.35);
    }
  `],
})
export class BottomNavComponent {
  protected readonly left: Tab[] = [
    { path: '/', label: 'Početna', icon: 'home', exact: true },
    { path: '/udomi', label: 'Udomi', icon: 'heart' },
  ];
  protected readonly right: Tab[] = [
    { path: '/izgubljeno-nadjeno', label: 'Izgubljeno', icon: 'search' },
    { path: '/moj-nalog', label: 'Nalog', icon: 'user' },
  ];
}
