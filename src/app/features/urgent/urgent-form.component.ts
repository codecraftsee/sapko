import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormField, FormRoot, form, maxLength, validate } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { BloodGroup, Species } from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { UrgentPayload, UrgentService } from '../../core/services/urgent.service';
import { apiMessage } from '../../shared/api-error';
import { FORM_A11Y } from '../../shared/form-a11y';
import { IconComponent } from '../../shared/icon.component';
import { ListingCardComponent } from '../../shared/listing-card.component';
import { ListingCardData } from '../../shared/listing';
import { PhotoPickerComponent } from '../../shared/photo-picker.component';
import { PickedPhoto, sendPostPhotos } from '../../shared/photos';
import { requiredText } from '../../shared/validators';
import { todayIso } from '../../shared/dates';
import { BLOOD_GROUPS, HELP_TYPE_INFO, HelpType, helpTypeInfo } from './help-types';

interface UrgentModel {
  type: HelpType;
  species: Species;
  bloodGroup: BloodGroup;
  title: string;
  description: string;
  city: string;
  /** `yyyy-mm-dd`, or empty when there's no deadline. */
  deadline: string;
  phone: string;
  confirmed: boolean;
}

const PHONE = /^\+?[\d\s/-]{6,20}$/;

/** Ask for urgent help (blood, treatment, food, other): creates the request, then uploads photos. */
@Component({
  selector: 'app-urgent-form',
  imports: [RouterLink, FormRoot, FormField, FORM_A11Y, IconComponent, PhotoPickerComponent, ListingCardComponent],
  templateUrl: './urgent-form.component.html',
  styleUrls: ['../../shared/post-form.scss', './urgent-form.component.scss'],
})
export class UrgentFormComponent {
  readonly #urgent = inject(UrgentService);
  protected readonly auth = inject(AuthService);
  readonly #router = inject(Router);

  readonly #model = signal<UrgentModel>({
    type: 'blood',
    species: 'dog',
    bloodGroup: 'unknown',
    title: '',
    description: '',
    city: '',
    deadline: '',
    phone: '',
    confirmed: false,
  });
  /** The profile may still be loading when the form opens; fill the city once it arrives. */
  #prefilled = false;

  /** Read fresh on every check, so a form left open past midnight doesn't accept yesterday. */
  protected readonly today = todayIso;

  protected readonly f = form(
    this.#model,
    (p) => {
      requiredText(p.title, 'Unesite naslov, npr. šta je potrebno i za koga.');
      maxLength(p.title, 120, { message: 'Naslov može imati najviše 120 znakova.' });
      requiredText(p.description, 'Opišite situaciju i šta je tačno potrebno.');
      maxLength(p.description, 2000, { message: 'Opis može imati najviše 2000 znakova.' });
      requiredText(p.city, 'Unesite grad.');
      maxLength(p.city, 100, { message: 'Najviše 100 znakova.' });
      validate(p.deadline, ({ value }) =>
        !value() || value() >= todayIso() ? undefined : { kind: 'past', message: 'Rok ne može biti u prošlosti.' },
      );
      validate(p.phone, ({ value }) =>
        !value() || PHONE.test(value().trim())
          ? undefined
          : { kind: 'phone', message: 'Unesite broj telefona, npr. 064 123 4567.' },
      );
      validate(p.confirmed, ({ value }) =>
        value() ? undefined : { kind: 'confirm', message: 'Potvrdite da su podaci tačni.' },
      );
    },
    { submission: { action: async () => this.#publish() } },
  );

  protected readonly types = HELP_TYPE_INFO;
  protected readonly speciesOptions: { value: Species; label: string }[] = [
    { value: 'dog', label: 'Pas' },
    { value: 'cat', label: 'Mačka' },
  ];
  protected readonly selectedType = computed(() => helpTypeInfo(this.#model().type));
  protected readonly bloodGroups = computed(() => BLOOD_GROUPS[this.#model().species]);
  protected readonly descriptionLength = computed(() => this.#model().description.length);

  protected readonly photos = signal<PickedPhoto[]>([]);
  protected readonly busy = signal(false);
  protected readonly status = signal('');
  protected readonly error = signal('');
  /** Set once the request exists, so a retry only re-sends failed photos. */
  protected readonly createdId = signal<string | null>(null);
  protected readonly failedPhotos = signal(0);
  /** All photos went up but the cover couldn't be moved to the front. */
  protected readonly coverMisplaced = signal(false);

  protected readonly preview = computed<ListingCardData>(() => {
    const m = this.#model();
    return {
      id: 'preview',
      kind: 'urgent',
      badge: helpTypeInfo(m.type).label,
      title: m.title.trim() || 'Naslov poziva',
      meta: [m.city.trim(), 'upravo'].filter(Boolean).join(' · '),
      photoUrl: this.photos()[0]?.previewUrl,
      createdAt: new Date().toISOString(),
    };
  });

  constructor() {
    effect(() => {
      const user = this.auth.user();
      if (!user || this.#prefilled) return;
      this.#prefilled = true;
      untracked(() => this.#model.update((m) => ({ ...m, city: m.city || (user.city ?? '') })));
    });
  }

  protected setType(type: HelpType): void {
    this.f.type().value.set(type);
    // The blood-group select is removed for other types; start it fresh so what's shown is what's sent.
    if (type !== 'blood') this.f.bloodGroup().value.set('unknown');
  }

  protected setSpecies(species: Species): void {
    if (species === this.f.species().value()) return;
    this.f.species().value.set(species);
    // Blood groups differ between dogs and cats.
    this.f.bloodGroup().value.set('unknown');
  }

  protected openRequest(): void {
    const id = this.createdId();
    if (id) void this.#router.navigate(['/urgentno', id]);
  }

  protected async retryPhotos(): Promise<void> {
    const id = this.createdId();
    if (!id) return;
    if (await this.#sendPhotos(id)) this.openRequest();
  }

  async #publish(): Promise<undefined> {
    if (this.busy()) return undefined;
    this.busy.set(true);
    this.error.set('');
    const m = this.#model();
    const payload: UrgentPayload = {
      type: m.type,
      species: m.species,
      title: m.title.trim(),
      description: m.description.trim(),
      city: m.city.trim(),
      // Noon UTC keeps the same calendar day for anyone in Europe.
      deadline: m.deadline ? `${m.deadline}T12:00:00` : undefined,
      contact_phone: m.phone.trim() || undefined,
      extra_data: m.type === 'blood' && m.bloodGroup !== 'unknown' ? { blood_group: m.bloodGroup } : undefined,
    };
    try {
      this.status.set('Objavljujem poziv…');
      const created = await firstValueFrom(this.#urgent.create(payload));
      this.createdId.set(created.id);
      if (await this.#sendPhotos(created.id)) this.openRequest();
    } catch (e: unknown) {
      this.error.set(apiMessage(e) ?? 'Objava nije uspela. Proverite internet vezu i pokušajte ponovo.');
    } finally {
      this.busy.set(false);
      this.status.set('');
    }
    return undefined;
  }

  /** Resolves true when everything went up cleanly; otherwise the form stays to show what happened. */
  async #sendPhotos(requestId: string): Promise<boolean> {
    this.busy.set(true);
    this.status.set('Šaljem fotografije…');
    const { failed, coverMisplaced } = await sendPostPhotos(this.photos, {
      upload: (file) => this.#urgent.uploadPhoto(requestId, file),
      setCover: (photoId) => this.#urgent.setCover(requestId, photoId),
    });
    this.failedPhotos.set(failed);
    this.coverMisplaced.set(coverMisplaced);
    this.busy.set(false);
    this.status.set('');
    return failed === 0 && !coverMisplaced;
  }
}
