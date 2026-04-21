import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { form, FormField, required } from '@angular/forms/signals';
import { AdoptionService } from '../../core/services/adoption.service';
import { PetService } from '../../core/services/pet.service';
import { ThemeService } from '../../core/services/theme.service';
import { Species, Sex, Size } from '../../core/models/api.models';

interface AdoptionFormModel {
  species: Species | '';
  name: string;
  age_years: number | null;
  sex: Sex | '';
  size: Size | '';
  breed: string;
  description: string;
  vaccinated: boolean;
  neutered: boolean;
  city: string;
}

@Component({
  selector: 'app-adoption-form',
  imports: [FormField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <header class="page-header">
        <h1>Dodaj ljubimca za udomljavanje</h1>
        <p>Popunite podatke o ljubimcu koji treba dom.</p>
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
            <label>Veličina</label>
            <select [formField]="petForm.size">
              <option value="">Nepoznata</option>
              <option value="small">Mala</option>
              <option value="medium">Srednja</option>
              <option value="large">Velika</option>
            </select>
          </div>
        </div>

        <div class="field">
          <label>Rasa</label>
          <input type="text" [formField]="petForm.breed" placeholder="npr. Labrador" />
        </div>

        <div class="field">
          <label>Opis</label>
          <textarea [formField]="petForm.description" rows="3" placeholder="Karakter, navike, posebne napomene..."></textarea>
        </div>

        <div class="row-fields checkboxes">
          <label class="checkbox-label">
            <input type="checkbox" [formField]="petForm.vaccinated" /> Vakcinisan
          </label>
          <label class="checkbox-label">
            <input type="checkbox" [formField]="petForm.neutered" /> Kastriran / sterilisan
          </label>
        </div>

        <div class="field">
          <label>Grad *</label>
          <input type="text" [formField]="petForm.city" placeholder="npr. Beograd" />
          @if (petForm.city().touched() && petForm.city().invalid()) {
            @for (e of petForm.city().errors(); track e) {
              <span class="error">{{ e.message }}</span>
            }
          }
        </div>

        @if (apiError()) {
          <p class="api-error">{{ apiError() }}</p>
        }

        <button type="submit" class="btn-submit" [disabled]="submitting()">
          {{ submitting() ? 'Slanje...' : 'Dodaj oglas' }}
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
    input[type="text"], input[type="number"], select, textarea {
      padding: 0.6rem 0.85rem; border: 1px solid var(--color-border); border-radius: 8px;
      background: var(--color-surface); color: var(--color-text); font-family: var(--font-body); font-size: 0.95rem;
    }
    input:focus, select:focus, textarea:focus { outline: 2px solid var(--color-primary); outline-offset: -1px; border-color: transparent; }
    textarea { resize: vertical; }
    .row-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 1rem; }
    .checkboxes { display: flex; gap: 1.5rem; align-items: center; }
    .checkbox-label { display: flex; align-items: center; gap: 0.45rem; font-weight: 400; cursor: pointer; }
    .error { font-size: 0.8rem; color: #e53935; }
    .api-error { color: #e53935; font-size: 0.9rem; margin: 0; padding: 0.75rem 1rem; background: color-mix(in srgb, #e53935 10%, transparent); border-radius: 8px; }
    .btn-submit { align-self: flex-start; padding: 0.75rem 1.75rem; background: linear-gradient(135deg, var(--color-primary), var(--color-primary-light)); color: white; border: none; border-radius: var(--radius-card); font-weight: 600; font-size: 1rem; cursor: pointer; transition: transform 0.15s, box-shadow 0.2s; }
    .btn-submit:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 6px 18px color-mix(in srgb, var(--color-primary) 40%, transparent); }
    .btn-submit:disabled { opacity: 0.6; cursor: not-allowed; }
    .readonly { background: var(--color-surface); color: var(--color-text-muted); cursor: default; }
  `],
})
export class AdoptionFormComponent {
  private petSvc = inject(PetService);
  private adoptionSvc = inject(AdoptionService);
  private router = inject(Router);
  theme = inject(ThemeService);

  model = signal<AdoptionFormModel>({
    species: this.theme.petType(), name: '', age_years: null, sex: '', size: '',
    breed: '', description: '', vaccinated: false, neutered: false, city: '',
  });

  petForm = form(this.model, (s) => {
    required(s.name, { message: 'Ime je obavezno' });
    required(s.city, { message: 'Grad je obavezan' });
  });

  submitting = signal(false);
  apiError = signal<string | null>(null);

  onSubmit(event: Event): void {
    event.preventDefault();
    if (this.petForm.name().invalid() || this.petForm.city().invalid()) return;

    const m = { ...this.model(), species: this.theme.petType() };
    this.submitting.set(true);
    this.apiError.set(null);

    this.petSvc.create({
      species: m.species as Species,
      name: m.name,
      ...(m.age_years != null && { age_years: m.age_years }),
      ...(m.sex && { sex: m.sex as Sex }),
      ...(m.size && { size: m.size as Size }),
      ...(m.breed && { breed: m.breed }),
      ...(m.description && { description: m.description }),
      vaccinated: m.vaccinated,
      neutered: m.neutered,
    }).subscribe({
      next: (pet) => {
        this.adoptionSvc.create({ pet_id: pet.id, city: m.city }).subscribe({
          next: () => this.router.navigate(['/udomi']),
          error: () => {
            this.submitting.set(false);
            this.apiError.set('Greška pri kreiranju oglasa. Pokušajte ponovo.');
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
