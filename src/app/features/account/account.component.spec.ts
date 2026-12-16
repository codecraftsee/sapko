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

  async function openAs(user: User): Promise<void> {
    TestBed.inject(AuthService).loadCurrentUser().subscribe();
    http.expectOne(ME_URL).flush(user);
    fixture = TestBed.createComponent(AccountComponent);
    await settle();
    http.match((r) => r.url.endsWith('/mine')).forEach((r) => r.flush([]));
    await settle();
  }

  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  }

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
