import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AdoptionListing, AdoptionStatus } from '../../core/models/api.models';
import { AdoptionService } from '../../core/services/adoption.service';
import { AuthService } from '../../core/services/auth.service';
import { apiMessage, apiStatus } from '../../shared/api-error';
import { ContactCardComponent } from '../../shared/contact-card.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { IconComponent } from '../../shared/icon.component';
import { relativeTime, resolvePhotoUrl } from '../../shared/listing';

interface Fact {
  label: string;
  value: string;
}

const SIZE_LABEL = { small: 'Mali', medium: 'Srednji', large: 'Veliki' } as const;

@Component({
  selector: 'app-adoption-detail',
  imports: [RouterLink, NgOptimizedImage, ContactCardComponent, EmptyStateComponent, IconComponent],
  templateUrl: './adoption-detail.component.html',
  styleUrl: './adoption-detail.component.scss',
})
export class AdoptionDetailComponent {
  private readonly adoption = inject(AdoptionService);
  private readonly auth = inject(AuthService);
  private readonly title = inject(Title);

  /** Route param `:id` (withComponentInputBinding). */
  readonly id = input.required<string>();

  protected readonly listing = signal<AdoptionListing | null>(null);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly failed = signal(false);
  protected readonly selected = signal(0);
  protected readonly actionError = signal('');
  protected readonly acting = signal(false);
  protected readonly shared = signal(false);

  protected readonly photos = computed(() =>
    (this.listing()?.pet?.photos ?? []).map((p) => resolvePhotoUrl(p.url)).filter((u): u is string => !!u),
  );
  protected readonly mainPhoto = computed(() => this.photos()[this.selected()] ?? this.photos()[0]);
  protected readonly posted = computed(() => {
    const l = this.listing();
    return l ? relativeTime(l.created_at) : '';
  });
  protected readonly isOwner = computed(() => {
    const l = this.listing();
    const me = this.auth.user();
    return !!l && !!me && (l.owner?.id === me.id || l.pet?.owner_id === me.id);
  });
  protected readonly facts = computed<Fact[]>(() => {
    const pet = this.listing()?.pet;
    if (!pet) return [];
    const facts: Fact[] = [{ label: 'Vrsta', value: [pet.species === 'cat' ? 'Mačka' : 'Pas', pet.breed].filter(Boolean).join(', ') }];
    if (pet.age_years != null) facts.push({ label: 'Starost', value: years(pet.age_years) });
    if (pet.sex) facts.push({ label: 'Pol', value: pet.sex === 'male' ? 'Mužjak' : 'Ženka' });
    if (pet.size) facts.push({ label: 'Veličina', value: SIZE_LABEL[pet.size] });
    facts.push({ label: 'Vakcinisan', value: pet.vaccinated ? 'Da' : 'Ne' });
    facts.push({ label: 'Kastriran', value: pet.neutered ? 'Da' : 'Ne' });
    return facts;
  });

  constructor() {
    // SapkoTitleStrategy resets this title when the user navigates away.
    effect(() => {
      const id = this.id();
      void this.load(id);
    });
  }

  protected async load(id = this.id()): Promise<void> {
    this.loading.set(true);
    this.failed.set(false);
    this.notFound.set(false);
    try {
      const listing = await firstValueFrom(this.adoption.get(id));
      this.listing.set(listing);
      this.selected.set(0);
      this.title.setTitle(`${listing.pet?.name ?? 'Udomljavanje'} — Šapko`);
    } catch (e) {
      if (apiStatus(e) === 404) this.notFound.set(true);
      else this.failed.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  protected async setStatus(status: AdoptionStatus): Promise<void> {
    const l = this.listing();
    if (!l) return;
    this.acting.set(true);
    this.actionError.set('');
    try {
      const updated = await firstValueFrom(this.adoption.update(l.id, { status }));
      this.listing.set({ ...l, status: updated.status });
    } catch (e) {
      this.actionError.set(apiMessage(e) ?? 'Promena nije uspela. Pokušajte ponovo.');
    } finally {
      this.acting.set(false);
    }
  }

  protected async share(): Promise<void> {
    const url = window.location.href;
    const name = this.listing()?.pet?.name ?? 'Ljubimac';
    try {
      if (navigator.share) {
        await navigator.share({ title: `${name} traži dom — Šapko`, url });
      } else {
        await navigator.clipboard.writeText(url);
        this.shared.set(true);
        setTimeout(() => this.shared.set(false), 2500);
      }
    } catch {
      // The person closed the share sheet; nothing to do.
    }
  }
}

function years(n: number): string {
  if (n === 0) return 'manje od godinu dana';
  const lastTwo = n % 100;
  const last = n % 10;
  if (last === 1 && lastTwo !== 11) return `${n} godina`;
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return `${n} godine`;
  return `${n} godina`;
}
