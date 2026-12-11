import { environment } from '../../environments/environment';
import { AdoptionListing, Species, UrgentRequest, UrgentType } from '../core/models/api.models';

/** The four kinds of post a visitor can tell apart at a glance. */
export type ListingKind = 'adopt' | 'lost' | 'found' | 'urgent';

export interface ListingCardData {
  id: string;
  kind: ListingKind;
  badge: string;
  title: string;
  meta: string;
  /** Where the card leads; absent while that kind has no detail page yet. */
  link?: string[];
  photoUrl?: string;
  species?: Species;
  createdAt: string;
}

export const KIND_LABEL: Record<ListingKind, string> = {
  adopt: 'Udomljavanje',
  lost: 'Izgubljen',
  found: 'Pronađen',
  urgent: 'Hitno',
};

const URGENT_LABEL: Record<UrgentType, string> = {
  blood: 'Krv',
  food_donation: 'Hrana',
  medical_fundraising: 'Lečenje',
  other: 'Pomoć',
  lost_pet: 'Izgubljen',
  injured_stray: 'Pronađen',
};

/** Urgent types that are not lost/found reports: what the "Hitno" board shows. */
export const HELP_TYPES: UrgentType[] = ['blood', 'medical_fundraising', 'food_donation', 'other'];

export function urgentKind(type: UrgentType): ListingKind {
  if (type === 'lost_pet') return 'lost';
  if (type === 'injured_stray') return 'found';
  return 'urgent';
}

/** Photos stored on the API server come back as `/uploads/...`; external ones as full URLs. */
export function resolvePhotoUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  return url.startsWith('http') ? url : `${environment.apiUrl}${url}`;
}

/** The API sends UTC timestamps without a zone; read them as UTC, not local time. */
export function parseApiDate(iso: string): Date {
  const hasZone = /[zZ]|[+-]\d\d:?\d\d$/.test(iso);
  const hasTime = iso.includes('T');
  const date = new Date(hasZone || !hasTime ? iso : `${iso}Z`);
  return Number.isNaN(date.getTime()) ? new Date(0) : date;
}

export function relativeTime(iso: string, now: Date = new Date()): string {
  const date = parseApiDate(iso);
  const minutes = Math.round((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return 'upravo';
  if (minutes < 60) return `pre ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `pre ${hours} h`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'juče';
  if (days < 30) return `pre ${days} dana`;
  return date.toLocaleDateString('sr-Latn-RS', { day: 'numeric', month: 'long', year: 'numeric' });
}

const SPECIES_LABEL: Record<Species, string> = { dog: 'Pas', cat: 'Mačka' };

export function fromAdoption(listing: AdoptionListing): ListingCardData {
  const pet = listing.pet;
  const sex = pet?.sex === 'male' ? 'mužjak' : pet?.sex === 'female' ? 'ženka' : undefined;
  const age = pet?.age_years != null ? `${pet.age_years} god` : undefined;
  const meta = [pet ? SPECIES_LABEL[pet.species] : undefined, sex, age, listing.city]
    .filter((part): part is string => !!part)
    .join(' · ');
  return {
    id: listing.id,
    kind: 'adopt',
    badge: KIND_LABEL.adopt,
    title: pet?.name ?? 'Ljubimac za udomljavanje',
    meta,
    // No link until the adoption detail page exists (MVP phase 2); a dead link would bounce to home.
    photoUrl: resolvePhotoUrl(pet?.photos?.[0]?.url),
    species: pet?.species,
    createdAt: listing.created_at,
  };
}

export function fromUrgent(request: UrgentRequest): ListingCardData {
  const kind = urgentKind(request.type);
  const link = kind === 'urgent' ? ['/urgentno', request.id] : ['/izgubljeno-nadjeno', request.id];
  return {
    id: request.id,
    kind,
    badge: URGENT_LABEL[request.type],
    title: request.title,
    meta: `${request.city} · ${relativeTime(request.created_at)}`,
    link,
    photoUrl: resolvePhotoUrl(request.photos?.[0]?.url),
    species: request.species,
    createdAt: request.created_at,
  };
}

/** Newest first, using the API's UTC timestamps. */
export function byNewest(a: ListingCardData, b: ListingCardData): number {
  return parseApiDate(b.createdAt).getTime() - parseApiDate(a.createdAt).getTime();
}
