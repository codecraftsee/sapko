import { Component, ElementRef, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormField, FormRoot, form, maxLength, validate } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { BloodGroup, Sex, Species } from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { DonorService } from '../../core/services/donor.service';
import { PetPayload, PetService } from '../../core/services/pet.service';
import { apiMessage, apiStatus } from '../../shared/api-error';
import { FORM_A11Y } from '../../shared/form-a11y';
import { requiredText } from '../../shared/validators';
import { todayIso } from '../../shared/dates';
import { BLOOD_GROUPS } from '../urgent/help-types';

interface DonorModel {
  species: Species;
  name: string;
  age: string;
  weight: string;
  sex: Sex | '';
  breed: string;
  bloodGroup: BloodGroup;
  /** `yyyy-mm-dd`, or empty when the pet hasn't donated (or the owner doesn't know). */
  lastDonation: string;
  city: string;
  phone: string;
  consent: boolean;
}

const PHONE = /^\+?[\d\s/-]{6,20}$/;
const WEIGHT = /^\d{1,3}([.,]\d{1,2})?$/;
const AGE = /^\d{0,2}$/;
/** The registry's guidance (see /donori); only a vet decides, so these only warn. */
const MIN_WEIGHT_KG: Record<Species, number> = { dog: 25, cat: 4 };
const MIN_AGE = 1;
const MAX_AGE = 8;

/** Parses "27,5" or "27.5"; null when empty or not a number. */
export const parseWeight = (value: string): number | null => {
  const v = value.trim().replace(',', '.');
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** Why the pet may not qualify as a donor, in the owner's words; empty when nothing stands out. */
export const eligibilityNotes = (species: Species, weightKg: number | null, ageYears: number | null): string[] => {
  const notes: string[] = [];
  const minWeight = MIN_WEIGHT_KG[species];
  if (weightKg != null && weightKg > 0 && weightKg < minWeight) {
    notes.push(`${species === 'cat' ? 'Mačke' : 'Psi'} donori obično imaju preko ${minWeight} kg.`);
  }
  if (ageYears != null && (ageYears < MIN_AGE || ageYears > MAX_AGE)) {
    notes.push(`Donori obično imaju između ${MIN_AGE} i ${MAX_AGE} godina.`);
  }
  return notes;
};

/** Register a pet as a blood donor: creates the pet, then its donor registration. */
@Component({
  selector: 'app-donor-form',
  imports: [RouterLink, FormRoot, FormField, FORM_A11Y],
  templateUrl: './donor-form.component.html',
  styleUrls: ['../../shared/post-form.scss', './donor-form.component.scss'],
})
export class DonorFormComponent {
  readonly #pets = inject(PetService);
  readonly #donors = inject(DonorService);
  readonly #auth = inject(AuthService);

  readonly #model = signal<DonorModel>(this.#emptyModel());
  /** The profile may still be loading when the form opens; fill city and phone once it arrives. */
  #prefilled = false;

  protected readonly today = todayIso;

  protected readonly f = form(
    this.#model,
    (p) => {
      requiredText(p.name, 'Unesite ime ljubimca.');
      maxLength(p.name, 60, { message: 'Ime može imati najviše 60 znakova.' });
      // Tested trimmed, as they are sent: phone keyboards and autofill add trailing spaces.
      validate(p.age, ({ value }) =>
        AGE.test(value().trim()) ? undefined : { kind: 'age', message: 'Unesite broj godina, npr. 3.' },
      );
      requiredText(p.weight, 'Unesite težinu u kilogramima.');
      validate(p.weight, ({ value }) =>
        !value().trim() || WEIGHT.test(value().trim())
          ? undefined
          : { kind: 'weight', message: 'Unesite težinu u kilogramima, npr. 28 ili 4,5.' },
      );
      maxLength(p.breed, 100, { message: 'Najviše 100 znakova.' });
      validate(p.lastDonation, ({ value }) =>
        !value() || value() <= todayIso() ? undefined : { kind: 'future', message: 'Datum ne može biti u budućnosti.' },
      );
      requiredText(p.city, 'Unesite grad.');
      maxLength(p.city, 100, { message: 'Najviše 100 znakova.' });
      validate(p.phone, ({ value }) =>
        !value() || PHONE.test(value().trim())
          ? undefined
          : { kind: 'phone', message: 'Unesite broj telefona, npr. 064 123 4567.' },
      );
      validate(p.consent, ({ value }) =>
        value() ? undefined : { kind: 'consent', message: 'Bez saglasnosti ne možemo da prijavimo ljubimca.' },
      );
    },
    { submission: { action: async () => this.#register() } },
  );

  protected readonly busy = signal(false);
  protected readonly error = signal('');
  /** The name of the pet just registered; shows the confirmation instead of the form. */
  protected readonly registered = signal<string | null>(null);
  /** Set once the pet exists, so a retry after a failed registration doesn't create a second pet. */
  #createdPetId: string | null = null;

  protected readonly speciesOptions: { value: Species; label: string }[] = [
    { value: 'dog', label: 'Pas' },
    { value: 'cat', label: 'Mačka' },
  ];
  protected readonly bloodGroups = computed(() => BLOOD_GROUPS[this.#model().species]);
  protected readonly notes = computed(() => {
    const m = this.#model();
    return eligibilityNotes(m.species, parseWeight(m.weight), m.age.trim() ? Number(m.age.trim()) : null);
  });

  private readonly doneTitle = viewChild<ElementRef<HTMLElement>>('doneTitle');

  constructor() {
    // The form is replaced by the confirmation, usually far above the submit button: take focus
    // (and the view) to it, so it isn't missed and screen readers announce it.
    effect(() => this.doneTitle()?.nativeElement.focus());
    effect(() => {
      const user = this.#auth.user();
      if (!user || this.#prefilled) return;
      this.#prefilled = true;
      untracked(() => this.#prefillContact());
    });
  }

  protected setSpecies(species: Species): void {
    if (species === this.f.species().value()) return;
    this.f.species().value.set(species);
    // Blood groups differ between dogs and cats.
    this.f.bloodGroup().value.set('unknown');
  }

  /** Start over for another pet; keeps the owner's city and phone. */
  protected registerAnother(): void {
    this.#createdPetId = null;
    this.registered.set(null);
    this.f().reset(this.#emptyModel());
    this.#prefillContact();
  }

  #emptyModel(): DonorModel {
    return {
      species: 'dog',
      name: '',
      age: '',
      weight: '',
      sex: '',
      breed: '',
      bloodGroup: 'unknown',
      lastDonation: '',
      city: '',
      phone: '',
      consent: false,
    };
  }

  #prefillContact(): void {
    const user = this.#auth.user();
    if (!user) return;
    this.#model.update((m) => ({ ...m, city: m.city || (user.city ?? ''), phone: m.phone || (user.phone ?? '') }));
  }

  async #register(): Promise<undefined> {
    if (this.busy()) return undefined;
    this.busy.set(true);
    this.error.set('');
    const m = this.#model();
    try {
      // City and phone live on the account; vets see them with the registration.
      const user = this.#auth.user();
      const city = m.city.trim();
      const phone = m.phone.trim();
      if (city !== (user?.city ?? '') || phone !== (user?.phone ?? '')) {
        await firstValueFrom(this.#auth.updateProfile({ city, phone }));
      }
      const payload: PetPayload = {
        species: m.species,
        name: m.name.trim(),
        age_years: m.age.trim() ? Number(m.age.trim()) : null,
        weight_kg: parseWeight(m.weight),
        sex: m.sex || null,
        breed: m.breed.trim() || null,
      };
      // On a retry the pet already exists: update it with any edits instead of creating another.
      const retry = this.#createdPetId !== null;
      let petId = this.#createdPetId;
      if (petId) {
        await firstValueFrom(this.#pets.update(petId, payload));
      } else {
        petId = (await firstValueFrom(this.#pets.create(payload))).id;
        this.#createdPetId = petId;
      }
      const donor = { blood_group: m.bloodGroup, last_donation_date: m.lastDonation || null };
      try {
        await firstValueFrom(this.#donors.create({ pet_id: petId, ...donor, consent: m.consent }));
      } catch (e: unknown) {
        // On a retry, 409 means the earlier attempt did register and only its answer was lost:
        // apply the form's current values to that registration instead of showing an error.
        if (!retry || apiStatus(e) !== 409) throw e;
        const existing = (await firstValueFrom(this.#donors.mine())).find((r) => r.pet_id === petId);
        if (!existing) throw e;
        await firstValueFrom(this.#donors.update(existing.id, { ...donor, active: true }));
      }
      this.registered.set(payload.name);
    } catch (e: unknown) {
      this.error.set(apiMessage(e) ?? 'Prijava nije uspela. Proverite internet vezu i pokušajte ponovo.');
    } finally {
      this.busy.set(false);
    }
    return undefined;
  }
}
