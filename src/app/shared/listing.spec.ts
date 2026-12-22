import { AdoptionListing, UrgentRequest } from '../core/models/api.models';
import { byNewest, fromAdoption, fromUrgent, resolvePhotoUrl } from './listing';

const urgent = (over: Partial<UrgentRequest> = {}): UrgentRequest => ({
  id: 'u1',
  author_id: 'a1',
  type: 'lost_pet',
  title: 'Tisa, crni mačak',
  description: 'Opis',
  city: 'Beograd',
  status: 'open',
  created_at: '2026-12-10T10:00:00Z',
  photos: [],
  ...over,
});

describe('listing helpers', () => {
  it('prefixes server-stored photos with the API address', () => {
    expect(resolvePhotoUrl('/uploads/x.jpg')).toMatch(/^https?:\/\/.+\/uploads\/x\.jpg$/);
    expect(resolvePhotoUrl('https://cdn.example/x.jpg')).toBe('https://cdn.example/x.jpg');
    expect(resolvePhotoUrl(undefined)).toBeUndefined();
  });

  it('maps lost, found and help requests to the right kind and page', () => {
    expect(fromUrgent(urgent()).kind).toBe('lost');
    expect(fromUrgent(urgent()).link).toEqual(['/izgubljeno-nadjeno', 'u1']);
    expect(fromUrgent(urgent({ type: 'injured_stray' })).kind).toBe('found');
    const help = fromUrgent(urgent({ type: 'blood' }));
    expect(help.kind).toBe('urgent');
    expect(help.badge).toBe('Krv');
    expect(help.link).toEqual(['/urgentno', 'u1']);
  });

  it('builds the adoption card line from the pet', () => {
    const listing: AdoptionListing = {
      id: 'l1',
      pet_id: 'p1',
      city: 'Beograd',
      status: 'open',
      created_at: '2026-12-10T10:00:00Z',
      pet: {
        id: 'p1',
        owner_id: 'a1',
        species: 'dog',
        name: 'Luka',
        age_years: 3,
        sex: 'male',
        vaccinated: true,
        neutered: true,
        created_at: '2026-12-10T10:00:00Z',
        photos: [],
      },
    };
    const card = fromAdoption(listing);
    expect(card.title).toBe('Luka');
    expect(card.meta).toBe('Pas · mužjak · 3 god · Beograd');
    expect(card.link).toEqual(['/udomi', 'l1']);
  });

  it('sorts newest first', () => {
    const older = fromUrgent(urgent({ id: 'a', created_at: '2026-12-01T10:00:00Z' }));
    const newer = fromUrgent(urgent({ id: 'b', created_at: '2026-12-09T10:00:00Z' }));
    expect([older, newer].sort(byNewest).map((c) => c.id)).toEqual(['b', 'a']);
  });
});

describe('safeReturnUrl', () => {
  it('only allows same-site paths', async () => {
    const { safeReturnUrl } = await import('../core/guards/auth.guard');
    expect(safeReturnUrl('/prijavi')).toBe('/prijavi');
    expect(safeReturnUrl('//evil.example')).toBe('/');
    expect(safeReturnUrl('https://evil.example')).toBe('/');
    expect(safeReturnUrl(null)).toBe('/');
  });
});
