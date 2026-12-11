import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../core/services/auth.service';
import { IconComponent } from '../shared/icon.component';
import { SapkoLogoComponent } from './sapko-logo.component';

interface NavLink {
  path: string;
  label: string;
}

/**
 * Top navigation.
 * Desktop: logo · section links · account + "Objavi oglas".
 * Phone (≤ 900px): logo · menu button that opens a full-screen sheet. The bottom bar
 * (BottomNavComponent) covers the most-used destinations.
 */
@Component({
  selector: 'app-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, SapkoLogoComponent, IconComponent],
  host: { '(document:keydown.escape)': 'closeMenu()' },
  template: `
    <header class="nav">
      <div class="ui-container inner">
        <a routerLink="/" class="brand" aria-label="Šapko, početna">
          <app-sapko-logo size="1.9rem" />
        </a>

        <nav class="links" aria-label="Glavni meni">
          @for (link of links; track link.path) {
            <a [routerLink]="link.path" routerLinkActive="active" ariaCurrentWhenActive="page">{{ link.label }}</a>
          }
        </nav>

        <div class="actions">
          @if (auth.isLoggedIn()) {
            <a routerLink="/moj-nalog" routerLinkActive="active" class="account">
              <span class="avatar" aria-hidden="true">{{ initials() }}</span>
              Moj nalog
            </a>
          } @else {
            <a routerLink="/prijava" class="ui-btn ui-btn--outline">Prijava</a>
          }
          <a routerLink="/prijavi" class="ui-btn ui-btn--primary">
            <app-icon name="plus" [size]="18" />Objavi oglas
          </a>
        </div>

        <button
          #menuButton
          type="button"
          class="menu-btn"
          [attr.aria-expanded]="menuOpen()"
          [attr.aria-controls]="menuOpen() ? 'mobile-menu' : null"
          [attr.aria-label]="menuOpen() ? 'Zatvori meni' : 'Otvori meni'"
          (click)="menuOpen.set(!menuOpen())"
        >
          <app-icon [name]="menuOpen() ? 'x' : 'menu'" [size]="24" />
        </button>
      </div>
    </header>

    @if (menuOpen()) {
      <!-- A disclosure menu: the rest of the page is made inert while it's open (see effect below). -->
      <div id="mobile-menu" class="sheet">
        <nav aria-label="Meni" class="sheet-links">
          <a #firstSheetLink routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Početna</a>
          @for (link of links; track link.path) {
            <a [routerLink]="link.path" routerLinkActive="active">{{ link.label }}</a>
          }
        </nav>
        <div class="sheet-actions">
          <a routerLink="/prijavi" class="ui-btn ui-btn--primary ui-btn--lg ui-btn--block">
            <app-icon name="plus" [size]="18" />Objavi oglas
          </a>
          @if (auth.isLoggedIn()) {
            <a routerLink="/moj-nalog" class="ui-btn ui-btn--outline ui-btn--lg ui-btn--block">Moj nalog</a>
            <button type="button" class="ui-btn ui-btn--outline ui-btn--lg ui-btn--block" (click)="logout()">
              Odjavi se
            </button>
          } @else {
            <a routerLink="/prijava" class="ui-btn ui-btn--outline ui-btn--lg ui-btn--block">Prijava</a>
            <a routerLink="/registracija" class="ui-btn ui-btn--outline ui-btn--lg ui-btn--block">Registracija</a>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    :host { display: block; position: sticky; top: 0; z-index: 50; }
    .nav { background: var(--bg-card); border-bottom: 1px solid var(--border); }
    .inner { height: 72px; display: flex; align-items: center; gap: 36px; }
    .brand { display: inline-flex; align-items: center; text-decoration: none; flex: none; }

    .links { display: flex; gap: 26px; flex: 1; }
    .links a {
      position: relative;
      color: var(--text);
      font-weight: 500;
      font-size: 15px;
      text-decoration: none;
      padding: 8px 0;
    }
    .links a:hover, .links a.active { color: var(--primary); }
    .links a.active::after {
      content: '';
      position: absolute;
      left: 0; right: 0; bottom: -2px;
      height: 2px;
      border-radius: 2px;
      background: var(--primary);
    }

    .actions { display: flex; align-items: center; gap: 12px; }
    .account {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 44px;
      color: var(--text);
      font-weight: 600;
      font-size: 15px;
      text-decoration: none;
    }
    .account:hover, .account.active { color: var(--primary); }
    .avatar {
      width: 36px; height: 36px;
      border-radius: 999px;
      background: var(--primary-soft-bg);
      color: #92400E;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      font-weight: 700;
    }

    .menu-btn {
      display: none;
      width: 44px; height: 44px;
      margin-left: auto;
      border: 0;
      border-radius: 10px;
      background: transparent;
      color: var(--text);
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }

    .sheet {
      position: fixed;
      inset: 60px 0 0 0;
      z-index: 49;
      background: var(--bg-card);
      padding: 12px 20px 32px;
      display: flex;
      flex-direction: column;
      gap: 24px;
      overflow-y: auto;
    }
    .sheet-links { display: flex; flex-direction: column; }
    .sheet-links a {
      display: flex;
      align-items: center;
      min-height: 56px;
      border-bottom: 1px solid var(--border);
      color: var(--text);
      font-size: 18px;
      font-weight: 600;
      text-decoration: none;
    }
    .sheet-links a.active { color: var(--primary); }
    .sheet-actions { display: flex; flex-direction: column; gap: 10px; }

    @media (max-width: 1080px) {
      .links { gap: 18px; }
      .inner { gap: 24px; }
    }
    @media (min-width: 901px) {
      .sheet { display: none; }
    }
    @media (max-width: 900px) {
      .inner { height: 60px; }
      .links, .actions { display: none; }
      .menu-btn { display: inline-flex; }
    }
  `],
})
export class NavComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly links: NavLink[] = [
    { path: '/udomi', label: 'Udomljavanje' },
    { path: '/izgubljeno-nadjeno', label: 'Izgubljeno i nađeno' },
    { path: '/urgentno', label: 'Hitno' },
    { path: '/donori', label: 'Donori krvi' },
    { path: '/kako-radi', label: 'Kako radi' },
  ];

  protected readonly menuOpen = signal(false);

  protected readonly initials = computed(() => {
    const user = this.auth.user();
    const source = user?.full_name?.trim() || user?.email || '';
    const parts = source.split(/\s+/).filter(Boolean);
    const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : source.slice(0, 2);
    return letters.toUpperCase();
  });

  private readonly menuButton = viewChild<ElementRef<HTMLButtonElement>>('menuButton');
  private readonly firstSheetLink = viewChild<ElementRef<HTMLAnchorElement>>('firstSheetLink');
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);

  constructor() {
    const destroyRef = inject(DestroyRef);
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed(destroyRef))
      .subscribe(() => this.menuOpen.set(false));

    // Widening the window past the phone breakpoint hides the sheet; close it so the page isn't left inert.
    const view = this.document.defaultView;
    const wide = typeof view?.matchMedia === 'function' ? view.matchMedia('(min-width: 901px)') : undefined;
    const onWide = (e: MediaQueryListEvent) => e.matches && this.menuOpen.set(false);
    wide?.addEventListener('change', onWide);
    destroyRef.onDestroy(() => wide?.removeEventListener('change', onWide));

    // While the menu is open: everything outside the header is inert (no focus, no clicks, hidden from
    // screen readers) and the page doesn't scroll. Focus goes into the menu and back to the button after.
    let wasOpen = false;
    effect(() => {
      const open = this.menuOpen();
      for (const el of this.document.querySelectorAll('main, app-site-footer, app-bottom-nav')) {
        el.toggleAttribute('inert', open);
      }
      this.document.body.style.overflow = open ? 'hidden' : '';
      if (open) {
        afterNextRender(() => this.firstSheetLink()?.nativeElement.focus(), { injector: this.injector });
      } else if (wasOpen) {
        this.menuButton()?.nativeElement.focus();
      }
      wasOpen = open;
    });
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  logout(): void {
    this.auth.logout();
    this.menuOpen.set(false);
    void this.router.navigateByUrl('/');
  }
}
