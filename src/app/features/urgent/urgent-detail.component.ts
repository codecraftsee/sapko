import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { UrgentRequest, UrgentStatus } from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { UrgentService } from '../../core/services/urgent.service';
import { apiMessage, apiStatus } from '../../shared/api-error';
import { ContactCardComponent } from '../../shared/contact-card.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { IconComponent } from '../../shared/icon.component';
import { parseApiDate, relativeTime, resolvePhotoUrl } from '../../shared/listing';
import { PhotoGalleryComponent } from '../../shared/photo-gallery.component';
import { ShareButtonComponent } from '../../shared/share-button.component';
import { bloodGroupLabel, helpTypeInfo, isHelpType } from './help-types';

interface Fact {
  label: string;
  value: string;
}

/** One call for help (blood, treatment, food, other), with the poster's contact and owner actions. */
@Component({
  selector: 'app-urgent-detail',
  imports: [RouterLink, ContactCardComponent, EmptyStateComponent, IconComponent, PhotoGalleryComponent, ShareButtonComponent],
  templateUrl: './urgent-detail.component.html',
  styleUrls: ['../../shared/post-detail.scss', './urgent-detail.component.scss'],
})
export class UrgentDetailComponent {
  private readonly urgent = inject(UrgentService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly title = inject(Title);

  /** Route param `:id` (withComponentInputBinding). */
  readonly id = input.required<string>();

  protected readonly request = signal<UrgentRequest | null>(null);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly failed = signal(false);
  protected readonly actionError = signal('');
  protected readonly acting = signal(false);

  protected readonly typeLabel = computed(() => {
    const r = this.request();
    return r && isHelpType(r.type) ? helpTypeInfo(r.type).label : 'Hitna pomoć';
  });
  protected readonly photos = computed(() =>
    (this.request()?.photos ?? []).map((p) => resolvePhotoUrl(p.url)).filter((u): u is string => !!u),
  );
  protected readonly posted = computed(() => {
    const r = this.request();
    return r ? relativeTime(r.created_at) : '';
  });
  protected readonly deadline = computed(() => {
    const d = this.request()?.deadline;
    return d ? parseApiDate(d).toLocaleDateString('sr-Latn-RS', { day: 'numeric', month: 'long', year: 'numeric' }) : null;
  });
  protected readonly isOwner = computed(() => {
    const r = this.request();
    const me = this.auth.user();
    return !!r && !!me && r.author_id === me.id;
  });
  protected readonly facts = computed<Fact[]>(() => {
    const r = this.request();
    if (!r) return [];
    const facts: Fact[] = [{ label: 'Potrebno', value: this.typeLabel() }];
    if (r.species) facts.push({ label: 'Za', value: r.species === 'cat' ? 'Mačku' : 'Psa' });
    const group = r.type === 'blood' ? bloodGroupLabel(r.extra_data?.['blood_group']) : null;
    if (group) facts.push({ label: 'Krvna grupa', value: group });
    facts.push({ label: 'Grad', value: r.city });
    const deadline = this.deadline();
    if (deadline) facts.push({ label: 'Potrebno do', value: deadline });
    return facts;
  });

  constructor() {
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
      const request = await firstValueFrom(this.urgent.get(id));
      // Lost and found reports have their own page, with possible matches.
      if (!isHelpType(request.type)) {
        await this.router.navigate(['/izgubljeno-nadjeno', id], { replaceUrl: true });
        return;
      }
      this.request.set(request);
      // SapkoTitleStrategy resets this title when the user navigates away.
      this.title.setTitle(`${request.title} — Šapko`);
    } catch (e) {
      if (apiStatus(e) === 404) this.notFound.set(true);
      else this.failed.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  protected async setStatus(status: UrgentStatus): Promise<void> {
    const r = this.request();
    if (!r) return;
    this.acting.set(true);
    this.actionError.set('');
    try {
      const updated = await firstValueFrom(this.urgent.update(r.id, { status }));
      this.request.set({ ...r, status: updated.status });
    } catch (e) {
      this.actionError.set(apiMessage(e) ?? 'Promena nije uspela. Pokušajte ponovo.');
    } finally {
      this.acting.set(false);
    }
  }
}
