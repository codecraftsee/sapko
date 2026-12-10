import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';
import { Species, UrgentRequest } from '../../core/models/api.models';
import { AdoptionService } from '../../core/services/adoption.service';
import { UrgentService } from '../../core/services/urgent.service';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { IconComponent, IconName } from '../../shared/icon.component';
import {
  HELP_TYPES,
  ListingCardData,
  ListingKind,
  byNewest,
  fromAdoption,
  fromUrgent,
  parseApiDate,
  relativeTime,
} from '../../shared/listing';
import { ListingCardComponent } from '../../shared/listing-card.component';

interface Intent {
  title: string;
  text: string;
  icon: IconName;
  tone: 'adopt' | 'lost' | 'found' | 'urgent';
  link: string;
}

interface HelpItem {
  id: string;
  badge: string;
  title: string;
  description: string;
  city: string;
  when: string;
}

type KindFilter = 'all' | ListingKind;
type SpeciesFilter = 'all' | Species;

const FEED_SIZE = 8;

const HELP_BADGE: Record<string, string> = {
  blood: 'Krv',
  medical_fundraising: 'Lečenje',
  food_donation: 'Hrana',
  other: 'Pomoć',
};

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, FormsModule, IconComponent, ListingCardComponent, EmptyStateComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent implements OnInit {
  private readonly adoption = inject(AdoptionService);
  private readonly urgent = inject(UrgentService);
  private readonly router = inject(Router);

  protected readonly intents: Intent[] = [
    { title: 'Udomite ljubimca', text: 'Psi i mačke koji čekaju dom', icon: 'heart', tone: 'adopt', link: '/udomi' },
    { title: 'Izgubio sam ljubimca', text: 'Objavite oglas za par minuta', icon: 'search', tone: 'lost', link: '/prijavi/izgubljen' },
    { title: 'Pronašao sam ljubimca', text: 'Pomozite mu da se vrati kući', icon: 'paw', tone: 'found', link: '/prijavi/pronadjen' },
    { title: 'Hitna pomoć', text: 'Krv, lečenje, hrana, smeštaj', icon: 'alert', tone: 'urgent', link: '/urgentno' },
  ];

  protected readonly kindTabs: { value: KindFilter; label: string }[] = [
    { value: 'all', label: 'Svi oglasi' },
    { value: 'adopt', label: 'Udomljavanje' },
    { value: 'lost', label: 'Izgubljeni' },
    { value: 'found', label: 'Pronađeni' },
    { value: 'urgent', label: 'Hitno' },
  ];

  protected readonly speciesTabs: { value: SpeciesFilter; label: string }[] = [
    { value: 'all', label: 'Svi' },
    { value: 'dog', label: 'Psi' },
    { value: 'cat', label: 'Mačke' },
  ];

  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly kind = signal<KindFilter>('all');
  protected readonly species = signal<SpeciesFilter>('all');
  protected city = '';

  private readonly cards = signal<ListingCardData[]>([]);
  private readonly helpRequests = signal<UrgentRequest[]>([]);

  protected readonly feed = computed(() =>
    this.cards()
      .filter((c) => this.kind() === 'all' || c.kind === this.kind())
      .filter((c) => this.species() === 'all' || c.species === this.species())
      .sort(byNewest)
      .slice(0, FEED_SIZE),
  );

  protected readonly hasAnyListing = computed(() => this.cards().length > 0);

  protected readonly help = computed<HelpItem[]>(() =>
    this.helpRequests()
      .slice()
      .sort((a, b) => parseApiDate(b.created_at).getTime() - parseApiDate(a.created_at).getTime())
      .slice(0, 2)
      .map((r) => ({
        id: r.id,
        badge: HELP_BADGE[r.type] ?? 'Hitno',
        title: r.title,
        description: r.description,
        city: r.city,
        when: r.deadline
          ? `rok: ${parseApiDate(r.deadline).toLocaleDateString('sr-Latn-RS', { day: 'numeric', month: 'long' })}`
          : relativeTime(r.created_at),
      })),
  );

  protected readonly skeletons = Array.from({ length: 4 }, (_, i) => i);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);
    let failures = 0;
    const adoption$ = this.adoption.list().pipe(
      map((rows) => rows.map(fromAdoption)),
      catchError(() => {
        failures++;
        return of<ListingCardData[]>([]);
      }),
    );
    const urgent$ = this.urgent.list().pipe(
      catchError(() => {
        failures++;
        return of<UrgentRequest[]>([]);
      }),
    );
    forkJoin([adoption$, urgent$]).subscribe(([adoptionCards, requests]) => {
      this.cards.set([...adoptionCards, ...requests.map(fromUrgent)]);
      this.helpRequests.set(requests.filter((r) => HELP_TYPES.includes(r.type)));
      this.failed.set(failures === 2);
      this.loading.set(false);
    });
  }

  protected searchCity(): void {
    const grad = this.city.trim();
    void this.router.navigate(['/udomi'], { queryParams: grad ? { grad } : {} });
  }

  protected resetFilters(): void {
    this.kind.set('all');
    this.species.set('all');
  }
}
