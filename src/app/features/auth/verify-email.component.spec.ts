import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { environment } from '../../../environments/environment';

const VERIFY_URL = `${environment.apiUrl}/api/auth/verify-email`;

describe('VerifyEmailComponent', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes, withComponentInputBinding()), provideHttpClient(), provideHttpClientTesting()],
    });
    harness = await RouterTestingHarness.create();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  /** Navigate and let the lazy-loaded page render (not awaited: its request stays pending). */
  const open = async (url: string): Promise<void> => {
    void harness.navigateByUrl(url);
    for (let i = 0; i < 100 && !harness.routeNativeElement?.querySelector('h1'); i++) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Potvrda email adrese');
  };

  const text = async (): Promise<string> => {
    await new Promise((resolve) => setTimeout(resolve)); // let the awaited response settle
    await harness.fixture.whenStable();
    return (harness.routeNativeElement?.textContent ?? '').replace(/\s+/g, ' ');
  };

  it('confirms the address with the token from the link', async () => {
    await open('/potvrda-emaila?token=abc');
    const req = http.expectOne((r) => r.url === VERIFY_URL);
    expect(req.request.params.get('token')).toBe('abc');
    req.flush({ message: 'Email adresa uspešno potvrđena' });

    expect(await text()).toContain('Email adresa uspešno potvrđena');
  });

  it('keeps the token when an old /verify-email link redirects', async () => {
    await open('/verify-email?token=old');
    const req = http.expectOne((r) => r.url === VERIFY_URL);
    expect(req.request.params.get('token')).toBe('old');
    expect(TestBed.inject(Router).url).toBe('/potvrda-emaila?token=old');
    req.flush({ message: 'Email adresa je već potvrđena' });

    expect(await text()).toContain('Email adresa je već potvrđena');
  });

  it('explains an expired link and where to get a new one', async () => {
    await open('/potvrda-emaila?token=abc');
    http.expectOne((r) => r.url === VERIFY_URL).flush({ detail: 'Token je istekao' }, { status: 400, statusText: 'Bad Request' });

    const shown = await text();
    expect(shown).toContain('Link je istekao');
    expect(shown).toContain('Moj nalog');
  });

  it('explains an invalid (replaced) link', async () => {
    await open('/potvrda-emaila?token=abc');
    http
      .expectOne((r) => r.url === VERIFY_URL)
      .flush({ detail: 'Nevažeći verifikacioni token' }, { status: 400, statusText: 'Bad Request' });

    expect(await text()).toContain('otvorite link iz najnovijeg emaila');
  });

  it('asks to retry when offline', async () => {
    await open('/potvrda-emaila?token=abc');
    http.expectOne((r) => r.url === VERIFY_URL).error(new ProgressEvent('error'));

    expect(await text()).toContain('Proverite internet vezu');
  });

  it('uses the first token when the parameter is repeated', async () => {
    await open('/potvrda-emaila?token=one&token=two');
    const req = http.expectOne((r) => r.url === VERIFY_URL);
    expect(req.request.params.get('token')).toBe('one');
    req.flush({ message: 'Email adresa uspešno potvrđena' });
    expect(await text()).toContain('uspešno potvrđena');
  });

  it('verifies again when only the token changes', async () => {
    await open('/potvrda-emaila?token=old');
    http.expectOne((r) => r.url === VERIFY_URL).flush({ detail: 'Token je istekao' }, { status: 400, statusText: 'Bad Request' });
    expect(await text()).toContain('Link je istekao');

    void harness.navigateByUrl('/potvrda-emaila?token=new');
    await new Promise((resolve) => setTimeout(resolve, 10));
    const req = http.expectOne((r) => r.url === VERIFY_URL);
    expect(req.request.params.get('token')).toBe('new');
    req.flush({ message: 'Email adresa uspešno potvrđena' });
    expect(await text()).toContain('uspešno potvrđena');
  });

  it('refreshes the logged-in user after confirming', async () => {
    localStorage.setItem('sapko.access', 'token');
    await open('/potvrda-emaila?token=abc');
    http.expectOne((r) => r.url === VERIFY_URL).flush({ message: 'Email adresa uspešno potvrđena' });

    const shown = await text();
    expect(shown).toContain('Na moj nalog');
    http.expectOne(`${environment.apiUrl}/api/auth/me`).flush({});
  });

  it('does not call the API without a token', async () => {
    await open('/potvrda-emaila');
    http.expectNone((r) => r.url === VERIFY_URL);

    expect(await text()).toContain('Link nije potpun');
  });
});
