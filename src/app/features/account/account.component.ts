import { Component, ElementRef, OnInit, computed, effect, inject, signal, viewChild } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormField, FormRoot, form, maxLength, required, validate } from '@angular/forms/signals';
import { catchError, firstValueFrom, forkJoin, of } from 'rxjs';
import { AdoptionListing, AdoptionStatus, DonorRegistration, UrgentRequest, UrgentStatus } from '../../core/models/api.models';
import { AdoptionService } from '../../core/services/adoption.service';
import { AuthService } from '../../core/services/auth.service';
import { DonorService } from '../../core/services/donor.service';
import { PetService } from '../../core/services/pet.service';
import { UrgentService } from '../../core/services/urgent.service';
import { apiMessage, apiStatus } from '../../shared/api-error';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { FORM_A11Y } from '../../shared/form-a11y';
import { IconComponent } from '../../shared/icon.component';
import { formatDate, parseApiDate, relativeTime } from '../../shared/dates';
import { ListingKind, fromAdoption, fromUrgent } from '../../shared/listing';
import { bloodGroupLabel } from '../urgent/help-types';

interface MyPost {
  id: string;
  source: 'adoption' | 'urgent';
  kind: ListingKind;
  badge: string;
  title: string;
  meta: string;
  link?: string[];
  photoUrl?: string;
  open: boolean;
  statusLabel: string;
  createdAt: string;
}

interface MyDonor {
  id: string;
  petId: string;
  name: string;
  meta: string;
  active: boolean;
}

interface ProfileModel {
  full_name: string;
  phone: string;
  city: string;
}

const ADOPTION_STATUS: Record<AdoptionStatus, string> = { open: 'Aktivan', adopted: 'Udomljen', closed: 'Zatvoren' };
const URGENT_STATUS: Record<UrgentStatus, string> = { open: 'Aktivan', resolved: 'Rešen', closed: 'Zatvoren' };
const PHONE = /^\+?[\d\s/-]{6,20}$/;

/** The logged-in user's profile and posts, with quick close/reopen. */
@Component({
  selector: 'app-account',
  imports: [RouterLink, NgOptimizedImage, FormRoot, FormField, FORM_A11Y, IconComponent, EmptyStateComponent],
  templateUrl: './account.component.html',
  styleUrl: './account.component.scss',
})
export class AccountComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  readonly #adoption = inject(AdoptionService);
  readonly #urgent = inject(UrgentService);
  readonly #donorService = inject(DonorService);
  readonly #pets = inject(PetService);
  readonly #router = inject(Router);

  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  readonly #adoptions = signal<AdoptionListing[]>([]);
  readonly #requests = signal<UrgentRequest[]>([]);
  readonly #donorRegs = signal<DonorRegistration[]>([]);
  /** Posts with a status change in flight, keyed by source + id. */
  protected readonly busyIds = signal<ReadonlySet<string>>(new Set());
  protected readonly postError = signal('');

  protected readonly posts = computed<MyPost[]>(() => {
    const fromListings = this.#adoptions().map((l): MyPost => {
      const card = fromAdoption(l);
      return {
        ...card,
        source: 'adoption',
        open: l.status === 'open',
        statusLabel: ADOPTION_STATUS[l.status],
        meta: `${l.city} · ${relativeTime(l.created_at)}`,
      };
    });
    const fromRequests = this.#requests().map((r): MyPost => ({
      ...fromUrgent(r),
      source: 'urgent',
      open: r.status === 'open',
      statusLabel: URGENT_STATUS[r.status],
    }));
    return [...fromListings, ...fromRequests].sort(
      (a, b) => parseApiDate(b.createdAt).getTime() - parseApiDate(a.createdAt).getTime(),
    );
  });

  protected readonly donors = computed<MyDonor[]>(() =>
    this.#donorRegs().map((d) => {
      const species = d.pet?.species === 'cat' ? 'Mačka' : 'Pas';
      const group = bloodGroupLabel(d.blood_group);
      const last = d.last_donation_date ? `poslednja donacija ${formatDate(d.last_donation_date, 'd.M.yyyy.')}` : '';
      return {
        id: d.id,
        petId: d.pet_id,
        name: d.pet?.name ?? 'Ljubimac',
        meta: [species, group ? `krvna grupa ${group}` : 'krvna grupa nepoznata', last].filter(Boolean).join(' · '),
        active: d.active,
      };
    }),
  );
  /** Donor registrations with a change in flight. */
  protected readonly busyDonors = signal<ReadonlySet<string>>(new Set());
  /** The registration whose delete button was pressed once and now asks to confirm. */
  protected readonly confirmingDelete = signal<string | null>(null);
  protected readonly donorError = signal('');
  protected readonly donorsFailed = signal(false);
  /**
   * Whether the adoption listings really loaded. Deleting a donor also deletes its pet, which
   * would take an adoption listing for the same pet with it (the API cascades), so the pet is
   * only deleted when we know no listing uses it.
   */
  #adoptionsLoaded = false;

  // ---- Email verification ----
  protected readonly resending = signal(false);
  protected readonly resendNote = signal<{ ok: boolean; text: string } | null>(null);

  protected async resendVerification(): Promise<void> {
    if (this.resending()) return;
    this.resending.set(true);
    this.resendNote.set(null);
    try {
      const res = await firstValueFrom(this.auth.resendVerification());
      this.resendNote.set({ ok: true, text: res.message });
    } catch (e) {
      if (apiStatus(e) === 400) {
        // Already confirmed (e.g. in another tab): refresh, which replaces the box with this note.
        this.resendNote.set({ ok: true, text: 'Vaša email adresa je već potvrđena.' });
        this.auth.loadCurrentUser().subscribe({ error: () => undefined });
      } else {
        this.resendNote.set({ ok: false, text: apiMessage(e) ?? 'Slanje nije uspelo. Proverite internet vezu.' });
      }
    } finally {
      this.resending.set(false);
    }
  }

  // ---- Profile (Signal Forms) ----
  protected readonly editing = signal(false);
  protected readonly profileError = signal('');
  protected readonly profileSaved = signal(false);
  readonly #profileModel = signal<ProfileModel>({ full_name: '', phone: '', city: '' });
  protected readonly profile = form(
    this.#profileModel,
    (p) => {
      maxLength(p.full_name, 100, { message: 'Najviše 100 znakova.' });
      maxLength(p.city, 100, { message: 'Najviše 100 znakova.' });
      validate(p.phone, ({ value }) =>
        !value() || PHONE.test(value().trim()) ? undefined : { kind: 'phone', message: 'Unesite broj telefona, npr. 064 123 4567.' },
      );
    },
    { submission: { action: async () => this.#saveProfile() } },
  );

  // ---- Delete account ----
  protected readonly deletingAccount = signal(false);
  protected readonly accountDeleted = signal(false);
  // The confirmation replaces the whole page while it is scrolled to the bottom: focus its heading,
  // which scrolls it into view and lets screen readers announce it.
  private readonly deletedTitle = viewChild<ElementRef<HTMLElement>>('deletedTitle');
  readonly #focusDeletedTitle = effect(() => this.deletedTitle()?.nativeElement.focus());
  protected readonly deleteError = signal('');
  readonly #deleteModel = signal({ password: '' });
  protected readonly deleteForm = form(
    this.#deleteModel,
    (p) => required(p.password, { message: 'Unesite lozinku.' }),
    { submission: { action: async () => this.#deleteAccount() } },
  );

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.donorsFailed.set(false);
    // A failed list comes through as null, so each section can say what it couldn't load.
    forkJoin([
      this.#adoption.mine().pipe(catchError(() => of(null))),
      this.#urgent.mine().pipe(catchError(() => of(null))),
      this.#donorService.mine().pipe(catchError(() => of(null))),
    ]).subscribe(([adoptions, requests, donors]) => {
      this.#adoptions.set(adoptions ?? []);
      this.#adoptionsLoaded = adoptions !== null;
      this.#requests.set(requests ?? []);
      this.#donorRegs.set(donors ?? []);
      this.failed.set(adoptions === null || requests === null);
      this.donorsFailed.set(donors === null);
      this.loading.set(false);
    });
  }

  protected startEdit(): void {
    const u = this.auth.user();
    this.#profileModel.set({ full_name: u?.full_name ?? '', phone: u?.phone ?? '', city: u?.city ?? '' });
    this.profileError.set('');
    this.profileSaved.set(false);
    this.editing.set(true);
  }

  async #saveProfile(): Promise<undefined> {
    const m = this.#profileModel();
    try {
      await firstValueFrom(
        this.auth.updateProfile({ full_name: m.full_name.trim(), phone: m.phone.trim(), city: m.city.trim() }),
      );
      this.editing.set(false);
      this.profileSaved.set(true);
    } catch (e) {
      this.profileError.set(apiMessage(e) ?? 'Čuvanje nije uspelo. Pokušajte ponovo.');
    }
    return undefined;
  }

  /** Close an open post (adopted / resolved) or reopen a closed one. */
  protected async toggle(post: MyPost): Promise<void> {
    const key = post.source + post.id;
    if (this.busyIds().has(key)) return;
    this.busyIds.update((ids) => new Set(ids).add(key));
    this.postError.set('');
    try {
      if (post.source === 'adoption') {
        const status: AdoptionStatus = post.open ? 'adopted' : 'open';
        const updated = await firstValueFrom(this.#adoption.update(post.id, { status }));
        this.#adoptions.update((list) => list.map((l) => (l.id === post.id ? { ...l, status: updated.status } : l)));
      } else {
        const status: UrgentStatus = post.open ? 'resolved' : 'open';
        const updated = await firstValueFrom(this.#urgent.update(post.id, { status }));
        this.#requests.update((list) => list.map((r) => (r.id === post.id ? { ...r, status: updated.status } : r)));
      }
    } catch (e) {
      this.postError.set(apiMessage(e) ?? 'Promena nije uspela. Pokušajte ponovo.');
    } finally {
      this.busyIds.update((ids) => {
        const next = new Set(ids);
        next.delete(key);
        return next;
      });
    }
  }

  /** Pause a registration (no more emails) or make it active again. */
  protected async toggleDonor(donor: MyDonor): Promise<void> {
    await this.#withDonorBusy(donor.id, async () => {
      const updated = await firstValueFrom(this.#donorService.update(donor.id, { active: !donor.active }));
      this.#donorRegs.update((list) => list.map((d) => (d.id === donor.id ? { ...d, active: updated.active } : d)));
    });
  }

  /** Remove the registration, and the pet profile made for it unless an adoption listing uses it. */
  protected async deleteDonor(donor: MyDonor): Promise<void> {
    this.confirmingDelete.set(null);
    await this.#withDonorBusy(donor.id, async () => {
      await firstValueFrom(this.#donorService.delete(donor.id));
      this.#donorRegs.update((list) => list.filter((d) => d.id !== donor.id));
      if (this.#adoptionsLoaded && !this.#adoptions().some((l) => l.pet_id === donor.petId)) {
        // The registration is gone either way; a leftover pet profile is harmless and invisible.
        this.#pets.delete(donor.petId).subscribe({ error: () => undefined });
      }
    });
  }

  async #withDonorBusy(id: string, work: () => Promise<void>): Promise<void> {
    if (this.busyDonors().has(id)) return;
    this.busyDonors.update((ids) => new Set(ids).add(id));
    this.donorError.set('');
    try {
      await work();
    } catch (e) {
      this.donorError.set(apiMessage(e) ?? 'Promena nije uspela. Pokušajte ponovo.');
    } finally {
      this.busyDonors.update((ids) => {
        const next = new Set(ids);
        next.delete(id);
        return next;
      });
    }
  }

  protected closeLabel(post: MyPost): string {
    if (!post.open) return 'Ponovo otvori';
    if (post.source === 'adoption') return 'Udomljen je';
    return post.kind === 'lost' || post.kind === 'found' ? 'Vraćen je kući' : 'Rešeno';
  }

  protected openDelete(): void {
    this.deleteError.set('');
    this.deleteForm().reset({ password: '' });
    this.deletingAccount.set(true);
  }

  protected cancelDelete(): void {
    this.deletingAccount.set(false);
  }

  async #deleteAccount(): Promise<undefined> {
    this.deleteError.set('');
    try {
      await firstValueFrom(this.auth.deleteAccount(this.#deleteModel().password));
      this.auth.logout();
      this.accountDeleted.set(true);
    } catch (e) {
      this.deleteError.set(
        apiStatus(e) === 400 ? 'Lozinka nije tačna.' : (apiMessage(e) ?? 'Brisanje nije uspelo. Pokušajte ponovo.'),
      );
    }
    return undefined;
  }

  protected logout(): void {
    this.auth.logout();
    void this.#router.navigateByUrl('/');
  }
}
