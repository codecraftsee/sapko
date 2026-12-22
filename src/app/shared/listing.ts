import { environment } from '../../environments/environment';
import { AdoptionListing, Species, UrgentRequest, UrgentType } from '../core/models/api.models';
import { parseApiDate, relativeTime } from './dates';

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

export const urgentKind = (type: UrgentType): ListingKind => {
  if (type === 'lost_pet') return 'lost';
  if (type === 'injured_stray') return 'found';
  return 'urgent';
};

/** Photos stored on the API server come back as `/uploads/...`; external ones as full URLs. */
export const resolvePhotoUrl = (url: string | undefined): string | undefined => {
  if (!url) return undefined;
  return url.startsWith('http') ? url : `${environment.apiUrl}${url}`;
};

const SPECIES_LABEL: Record<Species, string> = { dog: 'Pas', cat: 'Mačka' };

export const fromAdoption = (listing: AdoptionListing): ListingCardData => {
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
    link: ['/udomi', listing.id],
    photoUrl: resolvePhotoUrl(pet?.photos?.[0]?.url),
    species: pet?.species,
    createdAt: listing.created_at,
  };
};

export const fromUrgent = (request: UrgentRequest): ListingCardData => {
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
};

/** Newest first, using the API's UTC timestamps. */
export const byNewest = (a: ListingCardData, b: ListingCardData): number => {
  return parseApiDate(b.createdAt).getTime() - parseApiDate(a.createdAt).getTime();
};
