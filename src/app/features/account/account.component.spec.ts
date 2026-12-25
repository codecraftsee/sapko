import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ComponentFixture } from '@angular/core/testing';
import { AuthService } from '../../core/services/auth.service';
import { User } from '../../core/models/api.models';
import { environment } from '../../../environments/environment';
import { AccountComponent } from './account.component';

const ME_URL = `${environment.apiUrl}/api/auth/me`;
const RESEND_URL = `${environment.apiUrl}/api/auth/resend-verification`;

const USER: User = {
  id: 'u1',
  email: 'dana@test.rs',
  full_name: 'Dana',
  role: 'user',
  is_active: true,
  is_verified: false,
  created_at: '2026-12-16T10:00:00',
};

describe('AccountComponent email verification', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<AccountComponent>;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const openAs = async (user: User): Promise<void> => {
    TestBed.inject(AuthService).loadCurrentUser().subscribe();
    http.expectOne(ME_URL).flush(user);
    fixture = TestBed.createComponent(AccountComponent);
    await settle();
    http.match((r) => r.url.endsWith('/mine')).forEach((r) => r.flush([]));
    await settle();
  };

  const settle = async (): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };

  const page = (): string => (fixture.nativeElement.textContent as string).replace(/\s+/g, ' ');
  const resendButton = (): HTMLButtonElement | undefined =>
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.verify button') ?? undefined;

  it('shows nothing about verification for a confirmed user', async () => {
    await openAs({ ...USER, is_verified: true });
    expect(page()).not.toContain('Potvrdite email adresu');
    expect(resendButton()).toBeUndefined();
  });

  it('sends a new link and shows the confirmation', async () => {
    await openAs(USER);
    expect(page()).toContain('Potvrdite email adresu');

    resendButton()!.click();
    await settle();
    expect(resendButton()!.disabled).toBe(true);
    expect(resendButton()!.textContent).toContain('Šaljem');
    http.expectOne({ url: RESEND_URL, method: 'POST' }).flush({ message: 'Poslali smo novi link za potvrdu na vašu email adresu' });
    await settle();

    expect(page()).toContain('Poslali smo novi link');
    expect(resendButton()!.disabled).toBe(false);
  });

  it.each([
    [429, 'Link je upravo poslat. Sačekajte minut pa pokušajte ponovo.'],
    [503, 'Slanje emaila trenutno nije moguće. Pokušajte ponovo kasnije.'],
  ])('shows the API message on %i', async (status, detail) => {
    await openAs(USER);
    resendButton()!.click();
    await settle();
    http.expectOne(RESEND_URL).flush({ detail }, { status, statusText: 'Error' });
    await settle();

    const alert = (fixture.nativeElement as HTMLElement).querySelector('.verify [role="alert"]');
    expect(alert?.textContent).toContain(detail);
  });

  it('replaces the box with a note when the address was confirmed meanwhile', async () => {
    await openAs(USER);
    resendButton()!.click();
    await settle();
    http.expectOne(RESEND_URL).flush({ detail: 'Email adresa je već potvrđena' }, { status: 400, statusText: 'Bad Request' });
    await settle();
    http.expectOne(ME_URL).flush({ ...USER, is_verified: true });
    await settle();

    expect(page()).not.toContain('Potvrdite email adresu');
    expect(page()).toContain('Vaša email adresa je već potvrđena.');
  });
});

describe('AccountComponent donors', () => {
  const API = environment.apiUrl;
  const REG = {
    id: 'd1',
    pet_id: 'p1',
    blood_group: 'DEA_1_1-' as const,
    last_donation_date: '2026-11-03',
    consent: true,
    active: true,
    created_at: '2026-12-01T10:00:00',
    pet: { id: 'p1', owner_id: 'u1', species: 'dog' as const, name: 'Mrki', vaccinated: true, neutered: false, created_at: '', photos: [] },
  };
  let http: HttpTestingController;
  let fixture: ComponentFixture<AccountComponent>;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(AuthService).loadCurrentUser().subscribe();
    http.expectOne(ME_URL).flush({ ...USER, is_verified: true });
    fixture = TestBed.createComponent(AccountComponent);
    await settle();
    http.expectOne(`${API}/api/donors/mine`).flush([REG]);
    http.match((r) => r.url.endsWith('/mine')).forEach((r) => r.flush([]));
    await settle();
  });

  afterEach(() => http.verify());

  const settle = async (): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const donorRow = (): HTMLElement | null => el().querySelector('.donor');
  const button = (label: string): HTMLButtonElement | undefined =>
    Array.from(el().querySelectorAll<HTMLButtonElement>('.donor button')).find((b) => b.textContent?.includes(label));

  it('lists the registration with its blood group and last donation', () => {
    const text = donorRow()!.textContent!.replace(/\s+/g, ' ');
    expect(text).toContain('Mrki');
    expect(text).toContain('Aktivan');
    expect(text).toContain('Pas · krvna grupa DEA 1.1 negativna · poslednja donacija 3.11.2026.');
  });

  it('pauses a registration', async () => {
    button('Pauziraj')!.click();
    await settle();
    const put = http.expectOne({ url: `${API}/api/donors/d1`, method: 'PUT' });
    expect(put.request.body).toEqual({ active: false });
    put.flush({ ...REG, active: false });
    await settle();
    expect(donorRow()!.textContent).toContain('Pauziran');
    expect(button('Aktiviraj')).toBeDefined();
  });

  it('asks before deleting, then removes the registration and its pet', async () => {
    button('Obriši')!.click();
    await settle();
    expect(donorRow()!.textContent).toContain('Obrisati prijavu?');
    http.expectNone(`${API}/api/donors/d1`);

    button('Da, obriši')!.click();
    await settle();
    http.expectOne({ url: `${API}/api/donors/d1`, method: 'DELETE' }).flush(null);
    await settle();
    http.expectOne({ url: `${API}/api/pets/p1`, method: 'DELETE' }).flush(null);
    await settle();
    expect(donorRow()).toBeNull();
    expect(el().textContent).toContain('Prijavite ljubimca u registar donora krvi.');
  });
});

describe('AccountComponent when a list fails to load', () => {
  const API = environment.apiUrl;
  let http: HttpTestingController;
  let fixture: ComponentFixture<AccountComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const settle = async (): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };

  const open = async (fail: string, donors: unknown[] = []): Promise<void> => {
    TestBed.inject(AuthService).loadCurrentUser().subscribe();
    http.expectOne(ME_URL).flush({ ...USER, is_verified: true });
    fixture = TestBed.createComponent(AccountComponent);
    await settle();
    for (const r of http.match((req) => req.url.endsWith('/mine'))) {
      if (r.request.url.includes(fail)) r.flush({ detail: 'x' }, { status: 500, statusText: 'Error' });
      else r.flush(r.request.url.includes('/donors/') ? donors : []);
    }
    await settle();
  };

  const text = (selector: string): string =>
    ((fixture.nativeElement as HTMLElement).querySelector(selector)?.textContent ?? '').replace(/\s+/g, ' ');

  it('says in the donors section when only donors failed', async () => {
    await open('/donors/');
    expect(text('.donors')).toContain('Donori nisu učitani.');
    expect(text('.donors')).not.toContain('Prijavite ljubimca');
    expect(text('.posts:not(.donors)')).not.toContain('Deo oglasa nije učitan');
    expect(text('.posts:not(.donors)')).toContain('Još nemate oglasa');
  });

  it('keeps the pet when adoption listings did not load', async () => {
    await open('/adoption/', [
      { id: 'd1', pet_id: 'p1', blood_group: 'unknown', consent: true, active: true, created_at: '', pet: { name: 'Mrki', species: 'dog' } },
    ]);
    const buttons = (): HTMLButtonElement[] => Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.donor button'));
    buttons().find((b) => b.textContent?.includes('Obriši'))!.click();
    await settle();
    buttons().find((b) => b.textContent?.includes('Da, obriši'))!.click();
    await settle();
    http.expectOne({ url: `${API}/api/donors/d1`, method: 'DELETE' }).flush(null);
    await settle();
    http.expectNone(`${API}/api/pets/p1`);
  });
});

describe('AccountComponent account deletion', () => {
  const DELETE_URL = `${environment.apiUrl}/api/users/me`;
  let http: HttpTestingController;
  let fixture: ComponentFixture<AccountComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  const settle = async (): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const page = (): string => (el().textContent as string).replace(/\s+/g, ' ');
  const button = (text: string): HTMLButtonElement =>
    [...el().querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.includes(text))!;

  const openAndConfirm = async (password: string): Promise<void> => {
    localStorage.setItem('sapko.access', 'token');
    TestBed.inject(AuthService).loadCurrentUser().subscribe();
    http.expectOne(ME_URL).flush({ ...USER, is_verified: true });
    fixture = TestBed.createComponent(AccountComponent);
    await settle();
    http.match((r) => r.url.endsWith('/mine')).forEach((r) => r.flush([]));
    await settle();

    button('Obriši nalog').click();
    await settle();
    const input = el().querySelector<HTMLInputElement>('.delete-form input[type=password]')!;
    input.value = password;
    input.dispatchEvent(new Event('input'));
    button('Trajno obriši nalog').click();
    await settle();
  };

  it('asks for the password, deletes the account and logs out', async () => {
    await openAndConfirm('Test12345!');
    const req = http.expectOne({ url: DELETE_URL, method: 'DELETE' });
    expect(req.request.body).toEqual({ password: 'Test12345!' });
    req.flush(null, { status: 204, statusText: 'No Content' });
    await settle();

    expect(page()).toContain('Nalog je obrisan');
    expect(TestBed.inject(AuthService).user()).toBeNull();
    expect(localStorage.getItem('sapko.access')).toBeNull();
  });

  it('says so when the password is wrong and keeps the account', async () => {
    await openAndConfirm('wrong');
    http.expectOne({ url: DELETE_URL, method: 'DELETE' }).flush({ detail: 'Lozinka nije tačna' }, { status: 400, statusText: 'Bad Request' });
    await settle();

    expect(page()).toContain('Lozinka nije tačna.');
    expect(page()).not.toContain('Nalog je obrisan');
    expect(TestBed.inject(AuthService).user()).not.toBeNull();
  });

  it('sends nothing without a password', async () => {
    await openAndConfirm('');
    http.expectNone(DELETE_URL);
    expect(page()).toContain('Unesite lozinku.');
  });
});
