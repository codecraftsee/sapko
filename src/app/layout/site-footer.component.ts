import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SapkoLogoComponent } from './sapko-logo.component';

/** Site footer. Only links to pages that exist. */
@Component({
  selector: 'app-site-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SapkoLogoComponent],
  template: `
    <footer class="footer">
      <div class="ui-container inner">
        <div class="about">
          <span class="foot-brand"><app-sapko-logo size="1.8rem" /></span>
          <p>Besplatna platforma za udomljavanje, izgubljene i pronađene ljubimce, donore krvi i hitnu pomoć.</p>
        </div>
        <nav aria-label="Platforma" class="col">
          <strong>Platforma</strong>
          <a routerLink="/udomi">Udomljavanje</a>
          <a routerLink="/izgubljeno-nadjeno">Izgubljeno i nađeno</a>
          <a routerLink="/urgentno">Hitno</a>
          <a routerLink="/donori">Donori krvi</a>
        </nav>
        <nav aria-label="O Šapku" class="col">
          <strong>O Šapku</strong>
          <a routerLink="/kako-radi">Kako radi</a>
          <a routerLink="/prijavi">Objavi oglas</a>
          <a routerLink="/privatnost">Politika privatnosti</a>
        </nav>
      </div>
      <div class="ui-container foot-bottom">© {{ year }} Šapko</div>
    </footer>
  `,
  styles: [`
    .footer { background: var(--bg-deep); color: #E8DCCB; padding: 48px 0 28px; }
    .inner {
      display: grid;
      grid-template-columns: minmax(0, 1.5fr) repeat(2, minmax(0, 1fr));
      gap: 40px;
    }
    .about { display: flex; flex-direction: column; gap: 12px; }
    .about p { margin: 0; max-width: 340px; font-size: 14px; line-height: 1.6; color: #E8DCCB; }
    .col { display: flex; flex-direction: column; gap: 10px; }
    .col strong { font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase; color: #FFFFFF; }
    .col a { color: #E8DCCB; font-size: 14px; text-decoration: none; }
    .col a:hover { color: #FFFFFF; }
    .foot-bottom { margin-top: 32px; padding-top: 20px; border-top: 1px solid #4A3D31; font-size: 13px; }
    @media (max-width: 720px) {
      .inner { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .about { grid-column: 1 / -1; }
    }
    @media (max-width: 900px) {
      /* Room for the fixed bottom bar. */
      .footer { padding-bottom: 100px; }
    }
  `],
})
export class SiteFooterComponent {
  protected readonly year = new Date().getFullYear();
}
