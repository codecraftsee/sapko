import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormField, FormRoot, form, maxLength, pattern, validate } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { Sex, Size, Species } from '../../core/models/api.models';
import { AdoptionService } from '../../core/services/adoption.service';
import { AuthService } from '../../core/services/auth.service';
import { PetPayload, PetService } from '../../core/services/pet.service';
import { ListingCardComponent } from '../../shared/listing-card.component';
import { ListingCardData } from '../../shared/listing';
import { PhotoPickerComponent } from '../../shared/photo-picker.component';
import { PickedPhoto, sendPostPhotos } from '../../shared/photos';
import { apiMessage } from '../../shared/api-error';
import { FORM_A11Y } from '../../shared/form-a11y';
import { requiredText } from '../../shared/validators';

interface AdoptionModel {
  species: Species;
  name: string;
  age: string;
  sex: Sex | '';
  size: Size | '';
  breed: string;
  city: string;
  vaccinated: boolean;
  neutered: boolean;
  description: string;
  phone: string;
  confirmed: boolean;
}

const SEX_LABEL: Record<Sex, string> = { male: 'mužjak', female: 'ženka' };
const PHONE = /^\+?[\d\s/-]{6,20}$/;

/** Post a pet for adoption: creates the pet, the listing, then uploads photos. */
@Component({
  selector: 'app-adoption-form',
  imports: [RouterLink, FormRoot, FormField, FORM_A11Y, PhotoPickerComponent, ListingCardComponent],
  templateUrl: './adoption-form.component.html',
  styleUrl: '../../shared/post-form.scss',
})
export class AdoptionFormComponent {
  private readonly pets = inject(PetService);
  private readonly adoption = inject(AdoptionService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  private readonly model = signal<AdoptionModel>({
    species: 'dog',
    name: '',
    age: '',
    sex: '',
    size: '',
    breed: '',
    city: '',
    vaccinated: false,
    neutered: false,
    description: '',
    phone: '',
    confirmed: false,
  });
  /** The profile may still be loading when the form opens; fill city and phone once it arrives. */
  private prefilled = false;

  protected readonly f = form(
    this.model,
    (p) => {
      requiredText(p.name, 'Unesite ime ljubimca.');
      maxLength(p.name, 60, { message: 'Ime može imati najviše 60 znakova.' });
      pattern(p.age, /^\d{0,2}$/, { message: 'Unesite broj godina, npr. 3.' });
      requiredText(p.city, 'Unesite grad.');
      maxLength(p.city, 100, { message: 'Najviše 100 znakova.' });
      requiredText(p.description, 'Opišite ljubimca u par rečenica.');
      maxLength(p.description, 1000, { message: 'Opis može imati najviše 1000 znakova.' });
      validate(p.phone, ({ value }) =>
        !value() || PHONE.test(value().trim())
          ? undefined
          : { kind: 'phone', message: 'Unesite broj telefona, npr. 064 123 4567.' },
      );
      validate(p.confirmed, ({ value }) =>
        value() ? undefined : { kind: 'confirm', message: 'Potvrdite da su podaci tačni.' },
      );
    },
    { submission: { action: async () => this.publish() } },
  );

  protected readonly photos = signal<PickedPhoto[]>([]);
  protected readonly busy = signal(false);
  protected readonly status = signal('');
  protected readonly error = signal('');
  /** Set once the listing exists, so a retry only re-sends failed photos. */
  protected readonly published = signal<{ listingId: string; petId: string } | null>(null);
  protected readonly failedPhotos = signal(0);
  /** All photos went up but the cover couldn't be moved to the front. */
  protected readonly coverMisplaced = signal(false);
  /** Set once the pet exists, so a retry after a failed listing doesn't create a second pet. */
  private createdPetId: string | null = null;

  protected readonly speciesOptions: { value: Species; label: string }[] = [
    { value: 'dog', label: 'Pas' },
    { value: 'cat', label: 'Mačka' },
  ];

  protected readonly preview = computed<ListingCardData>(() => {
    const m = this.model();
    const meta = [
      m.species === 'cat' ? 'Mačka' : 'Pas',
      m.sex ? SEX_LABEL[m.sex] : '',
      m.age ? `${m.age} god` : '',
      m.city.trim(),
    ].filter(Boolean);
    return {
      id: 'preview',
      kind: 'adopt',
      badge: 'Udomljavanje',
      title: m.name.trim() || 'Ime ljubimca',
      meta: meta.join(' · '),
      photoUrl: this.photos()[0]?.previewUrl,
      createdAt: new Date().toISOString(),
    };
  });

  protected readonly descriptionLength = computed(() => this.model().description.length);

  constructor() {
    effect(() => {
      const user = this.auth.user();
      if (!user || this.prefilled) return;
      this.prefilled = true;
      untracked(() =>
        this.model.update((m) => ({
          ...m,
          city: m.city || (user.city ?? ''),
          phone: m.phone || (user.phone ?? ''),
        })),
      );
    });
  }

  protected setSpecies(species: Species): void {
    this.f.species().value.set(species);
  }

  protected openListing(): void {
    const done = this.published();
    if (done) void this.router.navigate(['/udomi', done.listingId]);
  }

  protected async retryPhotos(): Promise<void> {
    const done = this.published();
    if (!done) return;
    if (await this.sendPhotos(done.petId)) this.openListing();
  }

  private async publish(): Promise<undefined> {
    if (this.busy()) return undefined;
    this.busy.set(true);
    this.error.set('');
    const m = this.model();
    try {
      // The phone lives on the account, so an emptied field removes the saved number too.
      const phone = m.phone.trim();
      if (phone !== (this.auth.user()?.phone ?? '')) {
        this.status.set('Čuvam broj telefona…');
        await firstValueFrom(this.auth.updateProfile({ phone }));
      }
      this.status.set('Objavljujem oglas…');
      const payload: PetPayload = {
        species: m.species,
        name: m.name.trim(),
        age_years: m.age ? Number(m.age) : null,
        sex: m.sex || null,
        size: m.size || null,
        breed: m.breed.trim() || null,
        description: m.description.trim(),
        vaccinated: m.vaccinated,
        neutered: m.neutered,
      };
      // On a retry the pet already exists: update it with any edits instead of creating another.
      if (this.createdPetId) {
        await firstValueFrom(this.pets.update(this.createdPetId, payload));
      } else {
        this.createdPetId = (await firstValueFrom(this.pets.create(payload))).id;
      }
      const petId = this.createdPetId;
      const listing = await firstValueFrom(this.adoption.create({ pet_id: petId, city: m.city.trim() }));
      this.published.set({ listingId: listing.id, petId });
      if (await this.sendPhotos(petId)) this.openListing();
    } catch (e: unknown) {
      this.error.set(apiMessage(e) ?? 'Objava nije uspela. Proverite internet vezu i pokušajte ponovo.');
    } finally {
      this.busy.set(false);
      this.status.set('');
    }
    return undefined;
  }

  /** Resolves true when everything went up cleanly; otherwise the form stays to show what happened. */
  private async sendPhotos(petId: string): Promise<boolean> {
    this.busy.set(true);
    this.status.set('Šaljem fotografije…');
    const { failed, coverMisplaced } = await sendPostPhotos(this.photos, {
      upload: (file) => this.pets.uploadPhoto(petId, file),
      setCover: (photoId) => this.pets.setCover(petId, photoId),
    });
    this.failedPhotos.set(failed);
    this.coverMisplaced.set(coverMisplaced);
    this.busy.set(false);
    this.status.set('');
    return failed === 0 && !coverMisplaced;
  }
}

