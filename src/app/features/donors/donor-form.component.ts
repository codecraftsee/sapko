import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { form, FormField, required } from '@angular/forms/signals';
import { PetService } from '../../core/services/pet.service';
import { DonorService } from '../../core/services/donor.service';
import { ThemeService } from '../../core/services/theme.service';
import { BloodGroup, Sex, Species } from '../../core/models/api.models';

interface DonorFormModel {
  species: Species | '';
  name: string;
  age_years: number | null;
  sex: Sex | '';
  weight_kg: number | null;
  blood_group: BloodGroup | '';
  consent: boolean;
}

const BLOOD_GROUPS: BloodGroup[] = ['DEA_1_1+', 'DEA_1_1-', 'A', 'B', 'AB', 'unknown'];

@Component({
  selector: 'app-donor-form',
  imports: [FormField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <header class="page-header">
        <h1>Registruj donora krvi</h1>
        <p>Registrujte svog ljubimca kao potencijalnog donora krvi.</p>
      </header>

      <form class="form-card" (submit)="onSubmit($event)">
        <div class="field">
          <label>Vrsta</label>
          <input type="text" [value]="theme.petType() === 'dog' ? 'Pas' : 'Mačka'" readonly class="readonly" />
        </div>

        <div class="field">
          <label>Ime *</label>
          <input type="text" [formField]="petForm.name" placeholder="Ime ljubimca" />
          @if (petForm.name().touched() && petForm.name().invalid()) {
            @for (e of petForm.name().errors(); track e) {
              <span class="error">{{ e.message }}</span>
            }
          }
        </div>

        <div class="row-fields">
          <div class="field">
            <label>Starost (god.)</label>
            <input type="number" [formField]="petForm.age_years" />
          </div>
          <div class="field">
            <label>Pol</label>
            <select [formField]="petForm.sex">
              <option value="">Nepoznat</option>
              <option value="male">Muški</option>
              <option value="female">Ženski</option>
            </select>
          </div>
          <div class="field">
            <label>Težina (kg)</label>
            <input type="number" [formField]="petForm.weight_kg" />
          </div>
        </div>

        <div class="field">
          <label>Krvna grupa *</label>
          <select [formField]="petForm.blood_group">
            <option value="">Izaberite krvnu grupu</option>
            @for (bg of bloodGroups; track bg) {
              <option [value]="bg">{{ bg }}</option>
            }
          </select>
          @if (petForm.blood_group().touched() && petForm.blood_group().invalid()) {
            @for (e of petForm.blood_group().errors(); track e) {
              <span class="error">{{ e.message }}</span>
            }
          }
        </div>

        <div class="field">
          <label class="checkbox-label">
            <input type="checkbox" [formField]="petForm.consent" />
            Saglasan/na sam da moj ljubimac bude kontaktiran kao potencijalni donor *
          </label>
          @if (petForm.consent().touched() && petForm.consent().invalid()) {
            @for (e of petForm.consent().errors(); track e) {
              <span class="error">{{ e.message }}</span>
            }
          }
        </div>

        @if (apiError()) {
          <p class="api-error">{{ apiError() }}</p>
        }

        <button type="submit" class="btn-submit" [disabled]="submitting()">
          {{ submitting() ? 'Slanje...' : 'Registruj donora' }}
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
    input[type="text"], input[type="number"], select {
      padding: 0.6rem 0.85rem; border: 1px solid var(--color-border); border-radius: 8px;
      background: var(--color-surface); color: var(--color-text); font-family: var(--font-body); font-size: 0.95rem;
    }
    input:focus, select:focus { outline: 2px solid var(--color-primary); outline-offset: -1px; border-color: transparent; }
    .row-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 1rem; }
    .checkbox-label { display: flex; align-items: flex-start; gap: 0.5rem; font-weight: 400; cursor: pointer; line-height: 1.4; }
    .checkbox-label input { margin-top: 2px; flex-shrink: 0; }
    .error { font-size: 0.8rem; color: #e53935; }
    .api-error { color: #e53935; font-size: 0.9rem; margin: 0; padding: 0.75rem 1rem; background: color-mix(in srgb, #e53935 10%, transparent); border-radius: 8px; }
    .btn-submit { align-self: flex-start; padding: 0.75rem 1.75rem; background: linear-gradient(135deg, var(--color-primary), var(--color-primary-light)); color: white; border: none; border-radius: var(--radius-card); font-weight: 600; font-size: 1rem; cursor: pointer; transition: transform 0.15s, box-shadow 0.2s; }
    .btn-submit:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 6px 18px color-mix(in srgb, var(--color-primary) 40%, transparent); }
    .btn-submit:disabled { opacity: 0.6; cursor: not-allowed; }
    .readonly { background: var(--color-surface); color: var(--color-text-muted); cursor: default; }
  `],
})
export class DonorFormComponent {
  private petSvc = inject(PetService);
  private donorSvc = inject(DonorService);
  private router = inject(Router);
  theme = inject(ThemeService);

  readonly bloodGroups = BLOOD_GROUPS;

  model = signal<DonorFormModel>({
    species: this.theme.petType(), name: '', age_years: null, sex: '', weight_kg: null,
    blood_group: '', consent: false,
  });

  petForm = form(this.model, (s) => {
    required(s.name, { message: 'Ime je obavezno' });
    required(s.blood_group, { message: 'Krvna grupa je obavezna' });
    required(s.consent, { message: 'Saglasnost je obavezna' });
  });

  submitting = signal(false);
  apiError = signal<string | null>(null);

  onSubmit(event: Event): void {
    event.preventDefault();
    if (this.petForm.name().invalid() || this.petForm.blood_group().invalid() || this.petForm.consent().invalid()) return;

    const m = { ...this.model(), species: this.theme.petType() };
    this.submitting.set(true);
    this.apiError.set(null);

    this.petSvc.create({
      species: m.species as Species,
      name: m.name,
      ...(m.age_years != null && { age_years: m.age_years }),
      ...(m.sex && { sex: m.sex as Sex }),
      ...(m.weight_kg != null && { weight_kg: m.weight_kg }),
    }).subscribe({
      next: (pet) => {
        this.donorSvc.create({ pet_id: pet.id, blood_group: m.blood_group as BloodGroup, consent: true }).subscribe({
          next: () => this.router.navigate(['/donori']),
          error: () => {
            this.submitting.set(false);
            this.apiError.set('Greška pri registraciji donora. Pokušajte ponovo.');
          },
        });
      },
      error: () => {
        this.submitting.set(false);
        this.apiError.set('Greška pri čuvanju podataka o ljubimcu. Pokušajte ponovo.');
      },
    });
  }
}
