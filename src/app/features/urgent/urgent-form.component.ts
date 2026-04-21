import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { form, FormField, required } from '@angular/forms/signals';
import { UrgentService } from '../../core/services/urgent.service';
import { ThemeService } from '../../core/services/theme.service';
import { Species, UrgentType } from '../../core/models/api.models';

interface UrgentFormModel {
  type: UrgentType | '';
  title: string;
  description: string;
  city: string;
  species: Species | '';
  deadline: string;
  contact_phone: string;
}

const TYPE_LABELS: Record<UrgentType, string> = {
  blood: 'Krv',
  food_donation: 'Hrana',
  lost_pet: 'Izgubljeni ljubimac',
  injured_stray: 'Povređena lutalica',
  medical_fundraising: 'Lečenje (donacije)',
  other: 'Ostalo',
};

@Component({
  selector: 'app-urgent-form',
  imports: [FormField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <header class="page-header">
        <h1>Dodaj hitan oglas</h1>
        <p>Objavite hitan zahtev koji zahteva brzu reakciju zajednice.</p>
      </header>

      <form class="form-card" (submit)="onSubmit($event)">
        <div class="field">
          <label>Tip oglasa *</label>
          <select [formField]="urgentForm.type">
            <option value="">Izaberite tip</option>
            @for (entry of typeEntries; track entry[0]) {
              <option [value]="entry[0]">{{ entry[1] }}</option>
            }
          </select>
          @if (urgentForm.type().touched() && urgentForm.type().invalid()) {
            @for (e of urgentForm.type().errors(); track e) {
              <span class="error">{{ e.message }}</span>
            }
          }
        </div>

        <div class="field">
          <label>Naslov *</label>
          <input type="text" [formField]="urgentForm.title" placeholder="Kratki opis situacije" />
          @if (urgentForm.title().touched() && urgentForm.title().invalid()) {
            @for (e of urgentForm.title().errors(); track e) {
              <span class="error">{{ e.message }}</span>
            }
          }
        </div>

        <div class="field">
          <label>Opis *</label>
          <textarea [formField]="urgentForm.description" rows="4" placeholder="Detaljno opišite situaciju i šta je potrebno..."></textarea>
          @if (urgentForm.description().touched() && urgentForm.description().invalid()) {
            @for (e of urgentForm.description().errors(); track e) {
              <span class="error">{{ e.message }}</span>
            }
          }
        </div>

        <div class="row-fields">
          <div class="field">
            <label>Grad *</label>
            <input type="text" [formField]="urgentForm.city" placeholder="npr. Beograd" />
            @if (urgentForm.city().touched() && urgentForm.city().invalid()) {
              @for (e of urgentForm.city().errors(); track e) {
                <span class="error">{{ e.message }}</span>
              }
            }
          </div>
          <div class="field">
            <label>Vrsta životinje</label>
            <input type="text" [value]="theme.petType() === 'dog' ? 'Pas' : 'Mačka'" readonly class="readonly" />
          </div>
        </div>

        <div class="row-fields">
          <div class="field">
            <label>Rok (datum)</label>
            <input type="date" [formField]="urgentForm.deadline" />
          </div>
          <div class="field">
            <label>Kontakt telefon</label>
            <input type="tel" [formField]="urgentForm.contact_phone" placeholder="+381..." />
          </div>
        </div>

        @if (apiError()) {
          <p class="api-error">{{ apiError() }}</p>
        }

        <button type="submit" class="btn-submit" [disabled]="submitting()">
          {{ submitting() ? 'Slanje...' : 'Objavi oglas' }}
        </button>
      </form>
    </div>
  `,
  styles: [`
    :host { display: block; max-width: 680px; margin: 0 auto; padding: 2rem; }
    .page-header { margin-bottom: 1.5rem; }
    .page-header h1 { margin: 0 0 0.4rem; font-family: var(--font-display); }
    .page-header p { margin: 0; color: var(--color-text-muted); }
    .form-card { background: var(--color-surface-alt); border: 1px solid var(--color-border); border-radius: var(--radius-card); padding: 2rem; display: flex; flex-direction: column; gap: 1.25rem; }
    .field { display: flex; flex-direction: column; gap: 0.35rem; }
    label { font-size: 0.9rem; font-weight: 600; color: var(--color-text); }
    input[type="text"], input[type="tel"], input[type="date"], select, textarea {
      padding: 0.6rem 0.85rem; border: 1px solid var(--color-border); border-radius: 8px;
      background: var(--color-surface); color: var(--color-text); font-family: var(--font-body); font-size: 0.95rem;
    }
    input:focus, select:focus, textarea:focus { outline: 2px solid var(--color-primary); outline-offset: -1px; border-color: transparent; }
    textarea { resize: vertical; }
    .row-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; }
    .error { font-size: 0.8rem; color: #e53935; }
    .api-error { color: #e53935; font-size: 0.9rem; margin: 0; padding: 0.75rem 1rem; background: color-mix(in srgb, #e53935 10%, transparent); border-radius: 8px; }
    .btn-submit { align-self: flex-start; padding: 0.75rem 1.75rem; background: linear-gradient(135deg, var(--color-primary), var(--color-primary-light)); color: white; border: none; border-radius: var(--radius-card); font-weight: 600; font-size: 1rem; cursor: pointer; transition: transform 0.15s, box-shadow 0.2s; }
    .btn-submit:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 6px 18px color-mix(in srgb, var(--color-primary) 40%, transparent); }
    .btn-submit:disabled { opacity: 0.6; cursor: not-allowed; }
    .readonly { background: var(--color-surface); color: var(--color-text-muted); cursor: default; }
  `],
})
export class UrgentFormComponent {
  private urgentSvc = inject(UrgentService);
  private router = inject(Router);
  theme = inject(ThemeService);

  readonly typeEntries = Object.entries(TYPE_LABELS) as [UrgentType, string][];

  model = signal<UrgentFormModel>({
    type: '', title: '', description: '', city: '',
    species: this.theme.petType(), deadline: '', contact_phone: '',
  });

  urgentForm = form(this.model, (s) => {
    required(s.type, { message: 'Tip oglasa je obavezan' });
    required(s.title, { message: 'Naslov je obavezan' });
    required(s.description, { message: 'Opis je obavezan' });
    required(s.city, { message: 'Grad je obavezan' });
  });

  submitting = signal(false);
  apiError = signal<string | null>(null);

  onSubmit(event: Event): void {
    event.preventDefault();
    if (this.urgentForm.type().invalid() || this.urgentForm.title().invalid() || this.urgentForm.description().invalid() || this.urgentForm.city().invalid()) return;

    const m = this.model();
    this.submitting.set(true);
    this.apiError.set(null);

    this.urgentSvc.create({
      type: m.type as UrgentType,
      title: m.title,
      description: m.description,
      city: m.city,
      ...(m.species && { species: m.species as Species }),
      ...(m.deadline && { deadline: m.deadline }),
      ...(m.contact_phone && { contact_phone: m.contact_phone }),
    }).subscribe({
      next: () => this.router.navigate(['/urgentno']),
      error: () => {
        this.submitting.set(false);
        this.apiError.set('Greška pri kreiranju oglasa. Pokušajte ponovo.');
      },
    });
  }
}
