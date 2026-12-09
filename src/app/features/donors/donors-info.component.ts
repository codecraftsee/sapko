import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-donors-info',
  imports: [RouterLink],
  template: `
    <section class="intro">
      <span class="eyebrow">
        <span class="icon icon--sm icon--filled">bloodtype</span>
        Donori krvi
      </span>
      <h1>
        @if (theme.theme() === 'dog') {
          Jedan pas može spasiti život drugom
        } @else {
          Jedna mačka može spasiti život drugoj
        }
      </h1>
      <p class="lead">
        Kada ljubimac doživi traumu, operaciju ili tešku bolest, često mu je potrebna
        transfuzija krvi da preživi. Donori su zdravi psi i mačke čiji vlasnici su se
        dobrovoljno registrovali da pomognu u hitnim slučajevima.
      </p>
      <div class="cta">
        <a routerLink="/moj-nalog" class="btn btn--lg">
          @if (theme.theme() === 'dog') { Registruj svog psa kao donora }
          @else { Registruj svoju mačku kao donora }
        </a>
      </div>
    </section>

    <section class="criteria">
      <h2>
        @if (theme.theme() === 'dog') { Ko može biti pas donor? }
        @else { Ko može biti mačka donor? }
      </h2>
      <article class="card species">
        @if (theme.theme() === 'dog') {
          <span class="tile"><span class="icon icon--filled">pets</span></span>
          <h3>Kriterijumi za pse</h3>
          <ul>
            <li>Starost 1–8 godina</li>
            <li>Težina preko 25 kg</li>
            <li>Redovno vakcinisani</li>
            <li>Bez hroničnih bolesti</li>
            <li>Mirnog temperamenta</li>
          </ul>
        } @else {
          <span class="tile"><span class="icon icon--filled">cruelty_free</span></span>
          <h3>Kriterijumi za mačke</h3>
          <ul>
            <li>Starost 1–8 godina</li>
            <li>Težina preko 4 kg</li>
            <li>Isključivo stanari (indoor)</li>
            <li>Redovno vakcinisane</li>
            <li>Bez FeLV/FIV</li>
          </ul>
        }
      </article>
    </section>

    <section class="how">
      <h2>Kako funkcioniše?</h2>
      <ol class="steps">
        <li>
          <span class="step-num">1</span>
          <div>Registrujete svog ljubimca kao potencijalnog donora sa osnovnim podacima i krvnom grupom (ako je poznata).</div>
        </li>
        <li>
          <span class="step-num">2</span>
          <div>Kada neko u vašem gradu postavi hitan zahtev za krv koja odgovara, automatski vam šaljemo email.</div>
        </li>
        <li>
          <span class="step-num">3</span>
          <div>Vi odlučujete da li možete da pomognete — nikakvih obaveza.</div>
        </li>
      </ol>
    </section>
  `,
  styles: [`
    :host { display: block; max-width: 900px; margin: 0 auto; padding: 2rem; }

    .intro {
      text-align: center;
      padding: 3rem 1rem 2.5rem;
      background:
        radial-gradient(circle at 20% 0%, var(--primary-soft-bg) 0%, transparent 55%),
        radial-gradient(circle at 100% 100%, var(--urgent-soft-bg) 0%, transparent 50%);
      border-radius: var(--radius-lg);
      margin-bottom: 2.5rem;
    }
    .intro .eyebrow { margin-bottom: 1rem; }
    h1 {
      font-size: clamp(1.8rem, 4.5vw, 2.5rem);
      margin: 0 0 1rem;
      letter-spacing: -0.025em;
    }
    .lead {
      font-size: 1.1rem;
      color: var(--text-muted);
      line-height: 1.6;
      max-width: 640px;
      margin: 0 auto 2rem;
    }

    .criteria, .how { margin-top: 3rem; }
    h2 {
      position: relative;
      padding-left: 0.9rem;
      margin-bottom: 1.25rem;
    }
    h2::before {
      content: "";
      position: absolute; left: 0; top: 0.15em; bottom: 0.15em;
      width: 4px;
      background: var(--primary);
      border-radius: 2px;
    }

    .species {
      max-width: 520px;
      border-color: var(--primary);
      box-shadow: 0 0 0 3px var(--primary-soft-bg), var(--shadow-md);
    }
    .species h3 { margin: 0 0 0.5rem; font-size: 1.1rem; }
    .species ul { line-height: 1.8; color: var(--text); margin: 0; padding-left: 1.25rem; }

    .steps {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .steps li {
      display: flex;
      align-items: flex-start;
      gap: 0.9rem;
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 1rem 1.15rem;
    }
    .step-num {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center; justify-content: center;
      width: 32px; height: 32px;
      background: var(--primary-soft-bg);
      color: var(--primary-hover);
      border-radius: 50%;
      font-weight: 700;
      font-size: 0.95rem;
    }
    .steps li > div { padding-top: 0.2rem; line-height: 1.55; }
  `],
})
export class DonorsInfoComponent {
  theme = inject(ThemeService);
}
