import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { User } from '../../core/models/api.models';
import { environment } from '../../../environments/environment';
import { DonorFormComponent, eligibilityNotes, parseWeight } from './donor-form.component';

const API = environment.apiUrl;
const USER: User = {
  id: 'u1',
  email: 'dana@test.rs',
  full_name: 'Dana',
  city: 'Novi Sad',
  phone: '064 123 4567',
  role: 'user',
  is_active: true,
  is_verified: true,
  created_at: '2026-12-16T10:00:00',
};

describe('donor eligibility helpers', () => {
  it('parses weights with a comma or a dot', () => {
    expect(parseWeight('27,5')).toBe(27.5);
    expect(parseWeight(' 4.2 ')).toBe(4.2);
    expect(parseWeight('')).toBeNull();
    expect(parseWeight('abc')).toBeNull();
  });

  it('warns about weight and age outside the guidance, per species', () => {
    expect(eligibilityNotes('dog', 30, 4)).toEqual([]);
    expect(eligibilityNotes('dog', 12, 4)).toEqual(['Psi donori obično imaju preko 25 kg.']);
    expect(eligibilityNotes('cat', 3.5, null)).toEqual(['Mačke donori obično imaju preko 4 kg.']);
    expect(eligibilityNotes('cat', 5, 10)).toEqual(['Donori obično imaju između 1 i 8 godina.']);
    expect(eligibilityNotes('dog', null, null)).toEqual([]);
  });
});

describe('DonorFormComponent', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<DonorFormComponent>;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(AuthService).loadCurrentUser().subscribe();
    http.expectOne(`${API}/api/auth/me`).flush(USER);
    fixture = TestBed.createComponent(DonorFormComponent);
    await settle();
  });

  afterEach(() => http.verify());

  const settle = async (): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const page = (): string => (el().textContent ?? '').replace(/\s+/g, ' ');

  const type = (selector: string, value: string): void => {
    const input = el().querySelector<HTMLInputElement | HTMLSelectElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event(input instanceof HTMLSelectElement ? 'change' : 'input'));
  };

  const fillAndSubmit = async (): Promise<void> => {
    type('input[placeholder="npr. 28"]', '30,5');
    const inputs = el().querySelectorAll<HTMLInputElement>('input.ui-input[type="text"]');
    inputs[0].value = 'Mrki';
    inputs[0].dispatchEvent(new Event('input'));
    const group = Array.from(el().querySelectorAll('select')).find((s) => s.querySelector('option[value="DEA_1_1-"]'))!;
    group.value = 'DEA_1_1-';
    group.dispatchEvent(new Event('input'));
    group.dispatchEvent(new Event('change'));
    const consent = el().querySelector<HTMLInputElement>('.submit input[type="checkbox"]')!;
    consent.click();
    await settle();
    el().querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await settle();
  };

  it('prefills city and phone from the account', () => {
    expect(el().querySelector<HTMLInputElement>('input[autocomplete="address-level2"]')!.value).toBe('Novi Sad');
    expect(el().querySelector<HTMLInputElement>('input[type="tel"]')!.value).toBe('064 123 4567');
  });

  it('does not send without consent', async () => {
    el().querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await settle();
    expect(page()).toContain('Bez saglasnosti ne možemo da prijavimo ljubimca.');
    http.expectNone(() => true);
  });

  it('creates the pet, then the registration, and confirms', async () => {
    await fillAndSubmit();

    const pet = http.expectOne({ url: `${API}/api/pets`, method: 'POST' });
    expect(pet.request.body).toEqual(
      expect.objectContaining({ species: 'dog', name: 'Mrki', weight_kg: 30.5, age_years: null }),
    );
    pet.flush({ id: 'p1', name: 'Mrki', species: 'dog' });
    await settle();

    const reg = http.expectOne({ url: `${API}/api/donors`, method: 'POST' });
    expect(reg.request.body).toEqual({ pet_id: 'p1', blood_group: 'DEA_1_1-', last_donation_date: null, consent: true });
    reg.flush({ id: 'd1', pet_id: 'p1', blood_group: 'DEA_1_1-', consent: true, active: true, created_at: '' });
    await settle();

    expect(page()).toContain('Mrki je u registru donora. Hvala!');
  });

  it('retries without creating a second pet', async () => {
    await fillAndSubmit();
    http.expectOne({ url: `${API}/api/pets`, method: 'POST' }).flush({ id: 'p1', name: 'Mrki', species: 'dog' });
    await settle();
    http
      .expectOne({ url: `${API}/api/donors`, method: 'POST' })
      .flush({ detail: 'Greška' }, { status: 500, statusText: 'Server Error' });
    await settle();
    expect(el().querySelector('[role="alert"]')?.textContent).toContain('Greška');

    el().querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await settle();
    http.expectOne({ url: `${API}/api/pets/p1`, method: 'PUT' }).flush({ id: 'p1', name: 'Mrki', species: 'dog' });
    await settle();
    http
      .expectOne({ url: `${API}/api/donors`, method: 'POST' })
      .flush({ id: 'd1', pet_id: 'p1', blood_group: 'DEA_1_1-', consent: true, active: true, created_at: '' });
    await settle();
    expect(page()).toContain('Mrki je u registru donora.');
  });

  it('treats a 409 on retry as the earlier registration having gone through', async () => {
    await fillAndSubmit();
    http.expectOne({ url: `${API}/api/pets`, method: 'POST' }).flush({ id: 'p1', name: 'Mrki', species: 'dog' });
    await settle();
    http.expectOne({ url: `${API}/api/donors`, method: 'POST' }).error(new ProgressEvent('error'));
    await settle();

    el().querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await settle();
    http.expectOne({ url: `${API}/api/pets/p1`, method: 'PUT' }).flush({ id: 'p1', name: 'Mrki', species: 'dog' });
    await settle();
    http
      .expectOne({ url: `${API}/api/donors`, method: 'POST' })
      .flush({ detail: 'Ljubimac je već registrovan kao donor' }, { status: 409, statusText: 'Conflict' });
    await settle();
    http.expectOne(`${API}/api/donors/mine`).flush([{ id: 'd1', pet_id: 'p1' }]);
    await settle();
    const put = http.expectOne({ url: `${API}/api/donors/d1`, method: 'PUT' });
    expect(put.request.body).toEqual({ blood_group: 'DEA_1_1-', last_donation_date: null, active: true });
    put.flush({ id: 'd1', pet_id: 'p1', blood_group: 'DEA_1_1-', consent: true, active: true, created_at: '' });
    await settle();
    expect(page()).toContain('Mrki je u registru donora.');
  });

  it('accepts weight and age with stray spaces', async () => {
    for (const [selector, value] of [['input[placeholder="npr. 28"]', '28 '], ['input[placeholder="npr. 4"]', ' 4 ']]) {
      type(selector, value);
      el().querySelector(selector)!.dispatchEvent(new Event('blur'));
    }
    await settle();
    expect(el().querySelectorAll('.ui-error').length).toBe(0);
    expect(page()).not.toContain('Unesite težinu u kilogramima, npr.');
    expect(page()).not.toContain('Unesite broj godina');
  });
});
