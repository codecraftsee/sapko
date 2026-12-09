import { Injectable, computed, signal } from '@angular/core';
import { Species } from '../models/api.models';

export type Theme = 'dog' | 'cat';

const STORAGE_KEY = 'sapko.theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly theme = signal<Theme>(this.readInitial());

  // True when the user has explicitly chosen a theme (from the landing chooser
  // or the navbar toggle). Drives "first-time visitor" UX on the home page.
  readonly hasChosen = signal<boolean>(this.hasStoredTheme());

  // Theme acts as the site-wide species filter.
  readonly species = computed<Species>(() => this.theme() === 'dog' ? 'dog' : 'cat');

  constructor() {
    this.apply(this.theme());
  }

  set(theme: Theme) {
    this.theme.set(theme);
    this.hasChosen.set(true);
    this.apply(theme);
    try { localStorage.setItem(STORAGE_KEY, theme); } catch { /* ignore */ }
  }

  toggle() {
    this.set(this.theme() === 'dog' ? 'cat' : 'dog');
  }

  private apply(theme: Theme) {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset['theme'] = theme;
    }
  }

  private readInitial(): Theme {
    try {
      const v = localStorage.getItem(STORAGE_KEY);
      if (v === 'dog' || v === 'cat') return v;
    } catch { /* ignore */ }
    return 'dog';
  }

  private hasStoredTheme(): boolean {
    try {
      const v = localStorage.getItem(STORAGE_KEY);
      return v === 'dog' || v === 'cat';
    } catch {
      return false;
    }
  }
}
