import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { form, FormField, required } from '@angular/forms/signals';
import { AuthService } from '../../core/services/auth.service';

interface ProfileFormModel {
  full_name: string;
  phone: string;
  city: string;
}

@Component({
  selector: 'app-account',
  imports: [RouterLink, FormField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="account">
      <h1>Moj nalog</h1>

      @if (auth.user(); as u) {
        <p><strong>{{ u.full_name || u.email }}</strong></p>
        <p class="meta">{{ u.email }} · {{ u.city || 'nepoznat grad' }}</p>
      }

      @if (showProfileBanner()) {
        <div class="banner" role="alert">
          <i data-lucide="info" class="banner-icon"></i>
          Dopunite podatke o kontaktu pre objave oglasa.
        </div>
      }

      <article class="profile-card">
        <header class="profile-header">
          <h2><i data-lucide="user" class="section-icon"></i> Kontakt podaci</h2>
          @if (!auth.profileComplete()) {
            <span class="badge-incomplete">Nepotpuno</span>
          }
        </header>
        <p class="muted">Ovi podaci se koriste kao kontakt na svim vašim oglasima.</p>

        <form class="profile-form" (submit)="onSave($event)">
          <div class="field">
            <label>Ime i prezime *</label>
            <input type="text" [formField]="profileForm.full_name" placeholder="npr. Ana Petrović" />
            @if (profileForm.full_name().touched() && profileForm.full_name().invalid()) {
              @for (e of profileForm.full_name().errors(); track e) {
                <span class="error">{{ e.message }}</span>
              }
            }
          </div>
          <div class="field">
            <label>Telefon *</label>
            <input type="tel" [formField]="profileForm.phone" placeholder="+381..." />
            @if (profileForm.phone().touched() && profileForm.phone().invalid()) {
              @for (e of profileForm.phone().errors(); track e) {
                <span class="error">{{ e.message }}</span>
              }
            }
          </div>
          <div class="field">
            <label>Grad</label>
            <input type="text" [formField]="profileForm.city" placeholder="npr. Beograd" />
          </div>

          @if (apiError()) { <p class="api-error">{{ apiError() }}</p> }
          @if (saved()) { <p class="saved">Sačuvano.</p> }

          <button type="submit" class="btn-save" [disabled]="saving()">
            {{ saving() ? 'Čuvanje...' : 'Sačuvaj' }}
          </button>
        </form>
      </article>

      <div class="sections">
        <a routerLink="/udomi/dodaj" class="action-card">
          <h2><i data-lucide="paw-print" class="section-icon"></i> Dodaj ljubimca za udomljavanje</h2>
          <p>Objavite oglase za ljubimce koji traže novi dom.</p>
        </a>
        <a routerLink="/donori/registruj" class="action-card">
          <h2><i data-lucide="droplets" class="section-icon"></i> Registruj donora krvi</h2>
          <p>Prijavite svog ljubimca kao potencijalnog donora krvi.</p>
        </a>
        <a routerLink="/urgentno/novo" class="action-card">
          <h2><i data-lucide="siren" class="section-icon"></i> Dodaj hitan oglas</h2>
          <p>Objavite hitan zahtev koji zahteva brzu reakciju zajednice.</p>
        </a>
        <article class="action-card disabled">
          <h2><i data-lucide="mail" class="section-icon"></i> Poruke</h2>
          <p>Uskoro: razgovori sa zainteresovanim udomiteljima.</p>
        </article>
      </div>
    </section>
  `,
  styles: [`
    :host { display: block; max-width: 900px; margin: 0 auto; padding: 2rem; }
    .meta { color: var(--color-text-muted); }
    .banner { display: flex; align-items: center; gap: 0.5rem; padding: 0.75rem 1rem; background: color-mix(in srgb, var(--color-primary) 12%, transparent); border: 1px solid color-mix(in srgb, var(--color-primary) 35%, transparent); border-radius: 8px; color: var(--color-text); margin: 1rem 0; }
    .banner-icon { width: 1rem; height: 1rem; color: var(--color-primary); }
    .profile-card { background: var(--color-surface-alt); border: 1px solid var(--color-border); border-radius: var(--radius-card); padding: 1.5rem; box-shadow: var(--shadow-card); margin: 1.25rem 0; }
    .profile-header { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; margin-bottom: 0.25rem; }
    .profile-header h2 { display: flex; align-items: center; gap: 0.4rem; font-family: var(--font-display); margin: 0; }
    .badge-incomplete { background: #fde68a; color: #92400e; border-radius: 20px; padding: 0.2rem 0.7rem; font-size: 0.75rem; font-weight: 600; }
    .muted { color: var(--color-text-muted); margin: 0 0 1rem; }
    .profile-form { display: flex; flex-direction: column; gap: 1rem; }
    .field { display: flex; flex-direction: column; gap: 0.35rem; }
    label { font-size: 0.9rem; font-weight: 600; color: var(--color-text); }
    input[type="text"], input[type="tel"] {
      padding: 0.6rem 0.85rem; border: 1px solid var(--color-border); border-radius: 8px;
      background: var(--color-surface); color: var(--color-text); font-family: var(--font-body); font-size: 0.95rem;
    }
    input:focus { outline: 2px solid var(--color-primary); outline-offset: -1px; border-color: transparent; }
    .error { font-size: 0.8rem; color: #e53935; }
    .api-error { color: #e53935; font-size: 0.9rem; margin: 0; padding: 0.6rem 0.85rem; background: color-mix(in srgb, #e53935 10%, transparent); border-radius: 8px; }
    .saved { color: #15803d; font-size: 0.9rem; margin: 0; }
    .btn-save { align-self: flex-start; padding: 0.65rem 1.5rem; background: linear-gradient(135deg, var(--color-primary), var(--color-primary-light)); color: white; border: none; border-radius: var(--radius-card); font-weight: 600; cursor: pointer; transition: transform 0.15s, box-shadow 0.2s; }
    .btn-save:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 6px 18px color-mix(in srgb, var(--color-primary) 40%, transparent); }
    .btn-save:disabled { opacity: 0.6; cursor: not-allowed; }
    .sections { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1.25rem; margin-top: 1.5rem; }
    .action-card { background: var(--color-surface-alt); padding: 1.5rem; border: 1px solid var(--color-border); border-radius: var(--radius-card); box-shadow: var(--shadow-card); text-decoration: none; color: inherit; display: block; transition: box-shadow 0.2s, transform 0.2s; }
    .action-card:hover:not(.disabled) { box-shadow: var(--shadow-hover); transform: translateY(-2px); }
    .action-card.disabled { opacity: 0.55; cursor: default; }
    .action-card h2 { display: flex; align-items: center; gap: 0.4rem; font-family: var(--font-display); margin: 0 0 0.5rem; }
    .action-card p { margin: 0; color: var(--color-text-muted); font-size: 0.9rem; }
    .section-icon { width: 1.2rem; height: 1.2rem; color: var(--color-primary); }
  `],
})
export class AccountComponent {
  auth = inject(AuthService);
  private route = inject(ActivatedRoute);

  private requireProfileFlag = signal(this.route.snapshot.queryParamMap.get('requireProfile') === '1');
  showProfileBanner = computed(() => this.requireProfileFlag() && !this.auth.profileComplete());

  model = signal<ProfileFormModel>({
    full_name: this.auth.user()?.full_name ?? '',
    phone: this.auth.user()?.phone ?? '',
    city: this.auth.user()?.city ?? '',
  });

  profileForm = form(this.model, (s) => {
    required(s.full_name, { message: 'Ime i prezime je obavezno' });
    required(s.phone, { message: 'Telefon je obavezan' });
  });

  saving = signal(false);
  saved = signal(false);
  apiError = signal<string | null>(null);

  onSave(event: Event): void {
    event.preventDefault();
    if (this.profileForm.full_name().invalid() || this.profileForm.phone().invalid()) return;

    const m = this.model();
    this.saving.set(true);
    this.saved.set(false);
    this.apiError.set(null);

    this.auth.updateMe({
      full_name: m.full_name.trim(),
      phone: m.phone.trim(),
      city: m.city.trim() || undefined,
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.saved.set(true);
      },
      error: () => {
        this.saving.set(false);
        this.apiError.set('Greška pri čuvanju. Pokušajte ponovo.');
      },
    });
  }
}
