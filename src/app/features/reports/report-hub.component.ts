import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent, IconName } from '../../shared/icon.component';

interface PostKind {
  link: string;
  title: string;
  text: string;
  icon: IconName;
  tone: 'adopt' | 'lost' | 'found' | 'urgent';
}

/** "Objavi oglas": pick what kind of post to create. */
@Component({
  selector: 'app-report-hub',
  imports: [RouterLink, IconComponent],
  template: `
    <div class="ui-container page">
      <header class="head">
        <h1>Šta objavljujete?</h1>
        <p class="lead">Objava traje par minuta, a oglas je odmah vidljiv svima.</p>
      </header>
      <div class="grid">
        @for (k of kinds; track k.link) {
          <a class="kind" [routerLink]="k.link">
            <span class="icon" [class]="'icon tone-' + k.tone"><app-icon [name]="k.icon" [size]="24" /></span>
            <span class="text">
              <strong>{{ k.title }}</strong>
              <span>{{ k.text }}</span>
            </span>
            <app-icon name="chevron-right" class="chev" />
          </a>
        }
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .page { padding-top: 40px; padding-bottom: 72px; display: flex; flex-direction: column; gap: 28px; max-width: 880px; }
    .head h1 { margin: 0 0 8px; font-size: clamp(1.8rem, 4vw, 2.5rem); letter-spacing: -0.03em; }
    .lead { margin: 0; font-size: 17px; color: var(--text-muted); }
    .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
    .kind {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 22px;
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      color: var(--text);
      text-decoration: none;
    }
    .kind:hover { color: var(--text); border-color: var(--border-strong); box-shadow: var(--shadow-lg); }
    .text { display: flex; flex-direction: column; gap: 4px; flex: 1; min-width: 0; }
    .text strong { font-size: 18px; }
    .text span { font-size: 14px; line-height: 1.5; color: var(--text-muted); }
    .icon { width: 52px; height: 52px; flex: none; border-radius: 14px; display: flex; align-items: center; justify-content: center; }
    .tone-adopt { background: var(--primary-soft-bg); color: #92400E; }
    .tone-lost { background: var(--lost-soft-bg); color: #1D4ED8; }
    .tone-found { background: var(--found-soft-bg); color: #15803D; }
    .tone-urgent { background: var(--urgent-soft-bg); color: #B91C1C; }
    .chev { color: var(--text-muted); }
    @media (max-width: 720px) {
      .page { padding-top: 24px; padding-bottom: 32px; }
      .grid { grid-template-columns: minmax(0, 1fr); gap: 12px; }
      .kind { padding: 16px; }
    }
  `],
})
export class ReportHubComponent {
  protected readonly kinds: PostKind[] = [
    { link: '/udomi/novi', title: 'Ljubimac za udomljavanje', text: 'Pas ili mačka kojima tražite novi dom.', icon: 'heart', tone: 'adopt' },
    { link: '/prijavi/izgubljen', title: 'Izgubio sam ljubimca', text: 'Opis i mesto gde je poslednji put viđen.', icon: 'search', tone: 'lost' },
    { link: '/prijavi/pronadjen', title: 'Pronašao sam ljubimca', text: 'Da bi vlasnik mogao da ga pronađe.', icon: 'paw', tone: 'found' },
    { link: '/urgentno/novi', title: 'Potrebna je hitna pomoć', text: 'Krv, lečenje, hrana ili smeštaj.', icon: 'alert', tone: 'urgent' },
  ];
}
