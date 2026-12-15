import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

export const DEFAULT_TITLE = 'Šapko — Udomi, pomozi, postani donor';

/**
 * Uses the route's `title`, or the default one when the route has none, so a title a page set
 * itself (e.g. a pet's name on a detail page) doesn't stay behind after navigating away.
 */
@Injectable()
export class SapkoTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.title.setTitle(this.buildTitle(snapshot) ?? DEFAULT_TITLE);
  }
}
