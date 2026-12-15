import { Component, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormField, FormRoot, form, maxLength, validate } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { UrgentService } from '../../core/services/urgent.service';
import { Species, UrgentRequest, UrgentType } from '../../core/models/api.models';
import { apiMessage } from '../../shared/api-error';
import { FORM_A11Y } from '../../shared/form-a11y';
import { IconComponent } from '../../shared/icon.component';
import { MapPickerComponent } from '../../shared/map-picker.component';
import { relativeTime, resolvePhotoUrl } from '../../shared/listing';
import { requiredText } from '../../shared/validators';

type ReportKind = 'lost' | 'found';

interface ReportModel {
  species: Species;
  title: string;
  city: string;
  description: string;
  phone: string;
}

const PHONE = /^\+?[\d\s/-]{6,20}$/;

interface KindConfig {
  type: UrgentType;
  eyebrow: string;
  title: string;
  lead: string;
  titlePlaceholder: string;
  descPlaceholder: string;
  submitLabel: string;
  duplicatePrompt: string;
}

const CONFIGS: Record<ReportKind, KindConfig> = {
  lost: {
    type: 'lost_pet',
    eyebrow: 'Izgubljen ljubimac',
    title: 'Prijavi izgubljenog ljubimca',
    lead: 'Opišite ljubimca i poslednju lokaciju gde je viđen. Što više detalja, veće su šanse da ga neko prepozna.',
    titlePlaceholder: 'Npr. Izgubljen mačak Tisa, Vračar',
    descPlaceholder: 'Boja, veličina, prepoznatljive oznake, okovratnik, čip, ponašanje (plašljiv/druželjubiv)…',
    submitLabel: 'Objavi oglas',
    duplicatePrompt: 'Već ima oglasa u blizini za istu vrstu. Da li je vaš ljubimac neko od ovih?',
  },
  found: {
    type: 'injured_stray',
    eyebrow: 'Pronađen ljubimac',
    title: 'Prijavi pronađenog ljubimca',
    lead: 'Pre slanja, proverićemo da li već postoji oglas za istu životinju u blizini — kako bismo izbegli duplikate.',
    titlePlaceholder: 'Npr. Pronađen pas kod Ade Ciganlije',
    descPlaceholder: 'Boja, veličina, ima li okovratnik/čip, gde je sada (kod vas, kod vet, na ulici)…',
    submitLabel: 'Objavi oglas',
    duplicatePrompt: 'Već ima oglasa u blizini za istu vrstu. Da li je životinja koju ste pronašli neko od ovih?',
  },
};

@Component({
  selector: 'app-report-form',
  imports: [FormRoot, FormField, FORM_A11Y, IconComponent, MapPickerComponent],
  template: `
    <section class="page-header">
      <div class="container">
        <span class="eyebrow">
          <app-icon name="paw" [size]="15" />
          {{ cfg().eyebrow }}
        </span>
        <h1>{{ cfg().title }}</h1>
        <p class="lead">{{ cfg().lead }}</p>
      </div>
    </section>

    <section class="block">
      <div class="container container--form">
        <form [formRoot]="f">
          <div class="field">
            <span class="label" id="species-label">Vrsta</span>
            <div class="seg" role="group" aria-labelledby="species-label">
              <button type="button" class="seg__btn" [class.is-active]="f.species().value() === 'dog'"
                      [attr.aria-pressed]="f.species().value() === 'dog'" (click)="setSpecies('dog')">
                Pas
              </button>
              <button type="button" class="seg__btn" [class.is-active]="f.species().value() === 'cat'"
                      [attr.aria-pressed]="f.species().value() === 'cat'" (click)="setSpecies('cat')">
                Mačka
              </button>
            </div>
          </div>

          <div class="field">
            <label for="title">Naslov</label>
            <input id="title" type="text" [formField]="f.title" [placeholder]="cfg().titlePlaceholder" />
            @if (f.title().touched() && f.title().invalid()) {
              <span class="ui-error">{{ f.title().errors()[0].message }}</span>
            }
          </div>

          <div class="field">
            <label for="city">Grad</label>
            <input id="city" type="text" autocomplete="address-level2" [formField]="f.city" placeholder="Beograd" />
            @if (f.city().touched() && f.city().invalid()) {
              <span class="ui-error">{{ f.city().errors()[0].message }}</span>
            }
          </div>

          <div class="field">
            <label for="description">Opis</label>
            <textarea id="description" rows="5" [formField]="f.description" [placeholder]="cfg().descPlaceholder"></textarea>
            @if (f.description().touched() && f.description().invalid()) {
              <span class="ui-error">{{ f.description().errors()[0].message }}</span>
            }
          </div>

          <div class="field">
            <span class="label">Lokacija na mapi</span>
            <app-map-picker (pick)="onPickLocation($event)" (clearPick)="onClearLocation()" />
            <p class="hint">Bez lokacije nećemo moći da proverimo postojeće oglase u blizini.</p>
          </div>

          <div class="field">
            <label for="phone">Telefon za kontakt <span class="opt">(opciono)</span></label>
            <input id="phone" type="tel" autocomplete="tel" [formField]="f.phone" placeholder="064 123 4567" />
            @if (f.phone().touched() && f.phone().invalid()) {
              <span class="ui-error">{{ f.phone().errors()[0].message }}</span>
            }
          </div>

          @if (checkingDuplicates()) {
            <div class="dup dup--loading" role="status">
              <app-icon name="loader" class="spin" [size]="18" />
              <span>Proveravamo postojeće oglase u blizini…</span>
            </div>
          }

          @if (duplicates().length > 0 && !forceNew()) {
            <div class="dup">
              <div class="dup__head">
                <app-icon name="alert" [size]="18" />
                <strong>{{ cfg().duplicatePrompt }}</strong>
              </div>
              <div class="dup__list">
                @for (d of duplicates(); track d.id) {
                  <a [href]="'/izgubljeno-nadjeno/' + d.id" class="dup__item" target="_blank" rel="noopener">
                    @if (photoUrl(d); as src) {
                      <img [src]="src" alt="" class="dup__img" />
                    } @else {
                      <div class="dup__img dup__img--ph"><app-icon name="image" [size]="20" /></div>
                    }
                    <div class="dup__body">
                      <div class="dup__title">{{ d.title }}</div>
                      <div class="dup__meta">{{ d.city }} · {{ relativeTime(d.created_at) }}</div>
                    </div>
                  </a>
                }
              </div>
              <div class="dup__actions">
                <button type="button" class="btn btn--ghost" (click)="forceNew.set(true)">
                  Nije isti — nastavi sa novim oglasom
                </button>
              </div>
            </div>
          }

          @if (errorMsg()) {
            <div class="form-error" role="alert">{{ errorMsg() }}</div>
          }

          @if (createdId(); as id) {
            <div class="ui-alert ui-alert--info" role="status">
              <strong>Oglas je objavljen.</strong>
              Stranica oglasa nije mogla da se otvori. <a [href]="'/izgubljeno-nadjeno/' + id">Otvorite oglas</a>
            </div>
          }

          <div class="actions">
            <button type="submit" class="btn"
                    [disabled]="submitting() || !!createdId() || checkingDuplicates() || duplicatesPending()">
              @if (submitting()) {
                <app-icon name="loader" class="spin" [size]="17" /> Šaljemo…
              } @else {
                <app-icon name="check" [size]="17" /> {{ cfg().submitLabel }}
              }
            </button>
          </div>
        </form>
      </div>
    </section>
  `,
  styles: [`
    :host { display: block; }
    .container { max-width: 1180px; margin: 0 auto; padding: 0 1.5rem; }
    .container--form { max-width: 720px; }
    section.block { padding: 3rem 0 5rem; }

    .page-header {
      background:
        radial-gradient(circle at 12% 0%, color-mix(in srgb, var(--primary) 14%, transparent) 0%, transparent 60%),
        var(--bg-base);
      padding: 2.5rem 1.5rem 2rem;
      border-bottom: 1px solid var(--border);
    }
    .page-header h1 {
      font-size: clamp(1.7rem, 3.5vw, 2.2rem);
      margin: 0.6rem 0;
      letter-spacing: -0.025em;
      text-wrap: balance;
    }
    .page-header .lead {
      margin: 0; color: var(--text-muted);
      font-size: 1rem; max-width: 600px;
    }
    .eyebrow {
      display: inline-flex; align-items: center; gap: 0.4rem;
      padding: 0.3rem 0.8rem;
      background: var(--primary-soft-bg);
      color: var(--primary-hover);
      border: 1px solid var(--primary-soft-border);
      border-radius: var(--radius-pill);
      font-size: 0.72rem; font-weight: 600;
      letter-spacing: 0.08em; text-transform: uppercase;
    }

    .field { display: flex; flex-direction: column; gap: 0.45rem; margin-bottom: 1.25rem; }
    .field label,
    .field .label {
      font-size: 0.85rem; font-weight: 600;
      color: var(--text);
    }
    .field .opt { color: var(--text-faint); font-weight: 400; }
    .field input,
    .field textarea {
      width: 100%;
      padding: 0.7rem 0.85rem;
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      font: inherit; font-size: 0.95rem;
      color: var(--text);
      transition: border-color 0.15s, box-shadow 0.15s;
    }
    .field textarea { resize: vertical; min-height: 120px; }
    .field input:focus,
    .field textarea:focus {
      outline: none;
      border-color: var(--primary);
      box-shadow: 0 0 0 3px var(--focus-ring);
    }
    .field input.is-invalid,
    .field textarea.is-invalid { border-color: #B91C1C; }
    .hint { margin: 0.25rem 0 0; font-size: 0.8rem; color: var(--text-muted); }

    .seg { display: inline-flex; gap: 0.4rem; flex-wrap: wrap; }
    .seg__btn {
      display: inline-flex; align-items: center; gap: 0.4rem;
      padding: 0.55rem 1.05rem;
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius-pill);
      font: inherit; font-size: 0.9rem; font-weight: 500;
      color: var(--text); cursor: pointer;
      transition: all 0.15s;
    }
    .seg__btn:hover { border-color: var(--border-strong); }
    .seg__btn.is-active {
      background: var(--primary); color: var(--on-primary); border-color: var(--primary);
    }

    .dup {
      margin: 1.5rem 0;
      padding: 1.1rem 1.25rem;
      background: color-mix(in srgb, #f59e0b 8%, var(--bg-card));
      border: 1px solid color-mix(in srgb, #f59e0b 35%, var(--border));
      border-radius: var(--radius-md);
    }
    .dup--loading {
      background: var(--bg-card);
      border-style: dashed;
      color: var(--text-muted);
      display: flex; align-items: center; gap: 0.6rem;
      font-size: 0.9rem;
    }
    .dup__head {
      display: flex; align-items: center; gap: 0.5rem;
      font-size: 0.95rem; margin-bottom: 0.85rem;
    }
    .dup__head app-icon { color: #b45309; }
    .dup__list { display: flex; flex-direction: column; gap: 0.5rem; }
    .dup__item {
      display: flex; align-items: center; gap: 0.75rem;
      padding: 0.55rem 0.7rem;
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      color: inherit; text-decoration: none;
      transition: border-color 0.15s;
    }
    .dup__item:hover { border-color: var(--primary); color: inherit; }
    .dup__img {
      width: 56px; height: 56px;
      border-radius: var(--radius-sm);
      object-fit: cover; flex-shrink: 0;
    }
    .dup__img--ph {
      background: var(--bg-subtle);
      color: var(--text-faint);
      display: flex; align-items: center; justify-content: center;
    }
    .dup__body { display: flex; flex-direction: column; min-width: 0; }
    .dup__title {
      font-weight: 600; font-size: 0.92rem;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .dup__meta { font-size: 0.78rem; color: var(--text-muted); margin-top: 0.15rem; }
    .dup__actions { margin-top: 0.9rem; display: flex; gap: 0.6rem; }

    .form-error {
      margin: 1rem 0;
      padding: 0.7rem 0.9rem;
      background: var(--urgent-soft-bg);
      border: 1px solid var(--urgent-soft-border);
      border-radius: var(--radius-sm);
      color: var(--urgent);
      font-size: 0.9rem;
    }

    .actions { margin-top: 1.5rem; display: flex; gap: 0.75rem; flex-wrap: wrap; }
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem;
      padding: 0.8rem 1.5rem;
      background: var(--primary); color: var(--on-primary);
      border: none; border-radius: var(--radius-sm);
      font: inherit; font-size: 0.95rem; font-weight: 600;
      cursor: pointer;
      transition: background 0.15s, opacity 0.15s;
    }
    .btn:hover:not(:disabled) { background: var(--primary-hover); }
    .btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn--ghost {
      background: transparent; color: var(--primary);
      box-shadow: inset 0 0 0 1.5px var(--primary-soft-border);
    }
    .btn--ghost:hover:not(:disabled) {
      background: var(--primary-soft-bg);
      color: var(--primary-hover);
    }

    .spin { animation: spin 0.8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
  `],
})
export class ReportFormComponent {
  kind = input.required<ReportKind>();

  private svc = inject(UrgentService);
  private router = inject(Router);

  cfg = computed(() => CONFIGS[this.kind()]);

  private readonly model = signal<ReportModel>({ species: 'dog', title: '', city: '', description: '', phone: '' });
  protected readonly f = form(
    this.model,
    (p) => {
      requiredText(p.title, 'Unesite naslov, npr. ko je nestao ili pronađen i gde.');
      maxLength(p.title, 200, { message: 'Naslov može imati najviše 200 znakova.' });
      requiredText(p.city, 'Unesite grad.');
      maxLength(p.city, 100, { message: 'Najviše 100 znakova.' });
      requiredText(p.description, 'Opišite ljubimca: boju, veličinu, prepoznatljive oznake.');
      maxLength(p.description, 2000, { message: 'Opis može imati najviše 2000 znakova.' });
      validate(p.phone, ({ value }) =>
        !value() || PHONE.test(value().trim())
          ? undefined
          : { kind: 'phone', message: 'Unesite broj telefona, npr. 064 123 4567.' },
      );
    },
    { submission: { action: async () => this.submit() } },
  );

  lat = signal<number | null>(null);
  lng = signal<number | null>(null);

  checkingDuplicates = signal(false);
  duplicates = signal<UrgentRequest[]>([]);
  forceNew = signal(false);
  submitting = signal(false);
  errorMsg = signal('');
  /** Set when the report was created but its page couldn't be opened, so it isn't posted twice. */
  protected readonly createdId = signal<string | null>(null);
  // Plain counters, never rendered: they only let a late HTTP reply see that a newer one superseded it.
  private duplicateCheck = 0;
  private geocodeRequest = 0;

  /** Similar reports nearby that the user hasn't yet said are a different animal. */
  protected readonly duplicatesPending = computed(() => this.duplicates().length > 0 && !this.forceNew());

  protected setSpecies(species: Species): void {
    this.f.species().value.set(species);
    // Duplicates are matched by species, so check again for the new one.
    this.runDuplicateCheck();
  }

  onPickLocation(e: { lat: number; lng: number }): void {
    this.lat.set(e.lat);
    this.lng.set(e.lng);
    this.reverseGeocode(e.lat, e.lng);
    this.runDuplicateCheck();
  }

  private reverseGeocode(lat: number, lng: number): void {
    const request = ++this.geocodeRequest;
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=10&addressdetails=1&accept-language=sr`;
    fetch(url, { headers: { 'Accept': 'application/json' } })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        // A newer pin, or a cleared one, wins over a slow reply.
        if (request !== this.geocodeRequest || !data?.address) return;
        const a = data.address;
        const city = a.city || a.town || a.village || a.municipality || a.county;
        // Don't clobber a value the user already typed.
        if (city && !this.model().city.trim()) this.f.city().value.set(city);
      })
      .catch(() => { /* offline or rate-limited — leave the field for the user */ });
  }

  onClearLocation(): void {
    this.duplicateCheck += 1;
    this.geocodeRequest += 1;
    this.lat.set(null);
    this.lng.set(null);
    this.duplicates.set([]);
    this.forceNew.set(false);
    this.checkingDuplicates.set(false);
  }

  private runDuplicateCheck(): void {
    const lat = this.lat();
    const lng = this.lng();
    if (lat == null || lng == null) return;
    const check = ++this.duplicateCheck;
    this.checkingDuplicates.set(true);
    this.forceNew.set(false);
    this.svc
      .list({
        type: this.cfg().type,
        species: this.model().species,
        near_lat: lat,
        near_lng: lng,
        radius_m: 500,
        since_days: 7,
      })
      .subscribe({
        next: (rows) => {
          if (check !== this.duplicateCheck) return;
          this.duplicates.set(rows.slice(0, 5));
          this.checkingDuplicates.set(false);
        },
        error: () => {
          if (check !== this.duplicateCheck) return;
          this.duplicates.set([]);
          this.checkingDuplicates.set(false);
        },
      });
  }

  private async submit(): Promise<undefined> {
    if (this.submitting() || this.createdId() || this.checkingDuplicates() || this.duplicatesPending()) {
      return undefined;
    }
    this.errorMsg.set('');
    this.submitting.set(true);
    const m = this.model();
    let id: string;
    try {
      const created = await firstValueFrom(
        this.svc.create({
          type: this.cfg().type,
          species: m.species,
          title: m.title.trim(),
          description: m.description.trim(),
          city: m.city.trim(),
          lat: this.lat() ?? undefined,
          lng: this.lng() ?? undefined,
          contact_phone: m.phone.trim() || undefined,
        }),
      );
      id = created.id;
    } catch (e: unknown) {
      this.errorMsg.set(apiMessage(e) ?? 'Slanje nije uspelo. Proverite internet vezu i pokušajte ponovo.');
      this.submitting.set(false);
      return undefined;
    }
    // Open the new report, where the author also sees possible matches. If that fails (e.g. the
    // page's code can't load), the report still exists: lock the form and link to it instead.
    const opened = await this.router.navigate(['/izgubljeno-nadjeno', id]).catch(() => false);
    if (!opened) this.createdId.set(id);
    this.submitting.set(false);
    return undefined;
  }

  photoUrl(r: UrgentRequest): string | null {
    return resolvePhotoUrl(r.photos?.[0]?.url) ?? null;
  }

  relativeTime(iso: string): string {
    return relativeTime(iso);
  }
}
