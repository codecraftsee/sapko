import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormField, FormRoot, form, maxLength, validate } from '@angular/forms/signals';
import { catchError, firstValueFrom, forkJoin, of } from 'rxjs';
import { AdoptionListing, AdoptionStatus, UrgentRequest, UrgentStatus } from '../../core/models/api.models';
import { AdoptionService } from '../../core/services/adoption.service';
import { AuthService } from '../../core/services/auth.service';
import { UrgentService } from '../../core/services/urgent.service';
import { apiMessage, apiStatus } from '../../shared/api-error';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { FORM_A11Y } from '../../shared/form-a11y';
import { IconComponent } from '../../shared/icon.component';
import { ListingKind, fromAdoption, fromUrgent, parseApiDate, relativeTime } from '../../shared/listing';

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
  private readonly adoption = inject(AdoptionService);
  private readonly urgent = inject(UrgentService);
  private readonly router = inject(Router);

  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  private readonly adoptions = signal<AdoptionListing[]>([]);
  private readonly requests = signal<UrgentRequest[]>([]);
  /** Posts with a status change in flight, keyed by source + id. */
  protected readonly busyIds = signal<ReadonlySet<string>>(new Set());
  protected readonly postError = signal('');

  protected readonly posts = computed<MyPost[]>(() => {
    const fromListings = this.adoptions().map((l): MyPost => {
      const card = fromAdoption(l);
      return {
        ...card,
        source: 'adoption',
        open: l.status === 'open',
        statusLabel: ADOPTION_STATUS[l.status],
        meta: `${l.city} · ${relativeTime(l.created_at)}`,
      };
    });
    const fromRequests = this.requests().map((r): MyPost => ({
      ...fromUrgent(r),
      source: 'urgent',
      open: r.status === 'open',
      statusLabel: URGENT_STATUS[r.status],
    }));
    return [...fromListings, ...fromRequests].sort(
      (a, b) => parseApiDate(b.createdAt).getTime() - parseApiDate(a.createdAt).getTime(),
    );
  });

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
  private readonly profileModel = signal<ProfileModel>({ full_name: '', phone: '', city: '' });
  protected readonly profile = form(
    this.profileModel,
    (p) => {
      maxLength(p.full_name, 100, { message: 'Najviše 100 znakova.' });
      maxLength(p.city, 100, { message: 'Najviše 100 znakova.' });
      validate(p.phone, ({ value }) =>
        !value() || PHONE.test(value().trim()) ? undefined : { kind: 'phone', message: 'Unesite broj telefona, npr. 064 123 4567.' },
      );
    },
    { submission: { action: async () => this.saveProfile() } },
  );

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);
    let failures = 0;
    forkJoin([
      this.adoption.mine().pipe(catchError(() => (failures++, of<AdoptionListing[]>([])))),
      this.urgent.mine().pipe(catchError(() => (failures++, of<UrgentRequest[]>([])))),
    ]).subscribe(([adoptions, requests]) => {
      this.adoptions.set(adoptions);
      this.requests.set(requests);
      this.failed.set(failures > 0);
      this.loading.set(false);
    });
  }

  protected startEdit(): void {
    const u = this.auth.user();
    this.profileModel.set({ full_name: u?.full_name ?? '', phone: u?.phone ?? '', city: u?.city ?? '' });
    this.profileError.set('');
    this.profileSaved.set(false);
    this.editing.set(true);
  }

  private async saveProfile(): Promise<undefined> {
    const m = this.profileModel();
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
        const updated = await firstValueFrom(this.adoption.update(post.id, { status }));
        this.adoptions.update((list) => list.map((l) => (l.id === post.id ? { ...l, status: updated.status } : l)));
      } else {
        const status: UrgentStatus = post.open ? 'resolved' : 'open';
        const updated = await firstValueFrom(this.urgent.update(post.id, { status }));
        this.requests.update((list) => list.map((r) => (r.id === post.id ? { ...r, status: updated.status } : r)));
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

  protected closeLabel(post: MyPost): string {
    if (!post.open) return 'Ponovo otvori';
    if (post.source === 'adoption') return 'Udomljen je';
    return post.kind === 'lost' || post.kind === 'found' ? 'Vraćen je kući' : 'Rešeno';
  }

  protected logout(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/');
  }
}
