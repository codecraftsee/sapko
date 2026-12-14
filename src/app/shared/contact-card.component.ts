import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Poster } from '../core/models/api.models';
import { AuthService } from '../core/services/auth.service';
import { IconComponent } from './icon.component';

/**
 * Who posted a listing and how to reach them. The API only sends phone and email to logged-in
 * visitors, so anonymous visitors get a login button that brings them back here.
 */
@Component({
  selector: 'app-contact-card',
  imports: [RouterLink, IconComponent],
  template: `
    @if (poster(); as p) {
      <div class="who">
        <span class="avatar" aria-hidden="true">{{ initials() }}</span>
        <div class="who-text">
          <strong>{{ p.full_name || 'Korisnik Šapka' }}</strong>
          @if (p.city) {
            <span class="muted">{{ p.city }}</span>
          }
        </div>
      </div>
    }

    @if (isOwn()) {
      <p class="note">Ovo je vaš oglas.</p>
    } @else if (!auth.isLoggedIn()) {
      <a class="ui-btn ui-btn--primary ui-btn--lg ui-btn--block" routerLink="/prijava" [queryParams]="{ returnUrl: returnUrl() }">
        Prijavite se da vidite kontakt
      </a>
      <p class="note">Kontakt podatke vide samo prijavljeni korisnici. Registracija je besplatna.</p>
    } @else if (phone() || email()) {
      @if (phone(); as tel) {
        <a class="ui-btn ui-btn--primary ui-btn--lg ui-btn--block" [href]="'tel:' + tel.replace(spaces, '')">
          <app-icon name="phone" />{{ callLabel() }} {{ tel }}
        </a>
      }
      @if (email(); as mail) {
        <a class="ui-btn ui-btn--outline ui-btn--lg ui-btn--block" [href]="'mailto:' + mail + '?subject=' + subject()">
          <app-icon name="mail" />Pošalji email
        </a>
      }
      <p class="note">Kontakt je vidljiv samo prijavljenim korisnicima.</p>
    } @else {
      <p class="note">Objavljivač nije ostavio kontakt podatke.</p>
    }
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: 12px; }
    .who { display: flex; align-items: center; gap: 12px; }
    .who-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .avatar {
      width: 44px; height: 44px; flex: none;
      border-radius: 999px;
      background: var(--bg-subtle);
      color: var(--text-muted);
      display: flex; align-items: center; justify-content: center;
      font-weight: 700;
    }
    .muted { font-size: 13px; color: var(--text-muted); }
    .note { margin: 0; font-size: 13px; line-height: 1.5; color: var(--text-muted); }
  `],
})
export class ContactCardComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly poster = input<Poster | null | undefined>(null);
  /** A phone given on the post itself (urgent requests), preferred over the profile phone. */
  readonly postPhone = input<string | null | undefined>(null);
  readonly subjectText = input('Šapko oglas');
  readonly callLabel = input('Pozovi');

  protected readonly spaces = /[\s/-]/g;
  protected readonly phone = computed(() => this.postPhone() || this.poster()?.phone || null);
  protected readonly email = computed(() => this.poster()?.email || null);
  protected readonly subject = computed(() => encodeURIComponent(this.subjectText()));
  protected readonly isOwn = computed(() => !!this.poster() && this.poster()?.id === this.auth.user()?.id);
  protected readonly returnUrl = computed(() => this.router.url);
  protected readonly initials = computed(() => {
    const name = this.poster()?.full_name?.trim() || 'Š';
    const parts = name.split(/\s+/);
    return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : name.slice(0, 2)).toUpperCase();
  });
}
