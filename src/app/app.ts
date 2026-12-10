import { ChangeDetectionStrategy, Component, OnInit, afterNextRender, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { createIcons, icons } from 'lucide';
import { filter } from 'rxjs';
import { NavComponent } from './layout/nav.component';
import { BottomNavComponent } from './layout/bottom-nav.component';
import { SiteFooterComponent } from './layout/site-footer.component';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, NavComponent, BottomNavComponent, SiteFooterComponent],
  template: `
    <app-nav />
    <main>
      <router-outlet />
    </main>
    <app-site-footer />
    <app-bottom-nav />
  `,
  styles: [`
    main { min-height: calc(100vh - 120px); background: var(--bg-base); }
  `],
})
export class App implements OnInit {
  private readonly auth = inject(AuthService);

  private readonly router = inject(Router);

  constructor() {
    // Older pages still use <i data-lucide> placeholders, which lucide swaps for SVGs.
    afterNextRender(() => createIcons({ icons }));
  }

  ngOnInit(): void {
    if (this.auth.accessToken) {
      this.auth.loadCurrentUser().subscribe({ error: () => this.auth.logout() });
    }
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => setTimeout(() => createIcons({ icons }), 0));
  }
}
