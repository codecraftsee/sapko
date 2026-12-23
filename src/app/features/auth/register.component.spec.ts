import { TestBed, ComponentFixture } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { RegisterComponent } from './register.component';

const REGISTER_URL = `${environment.apiUrl}/api/auth/register`;

describe('RegisterComponent', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<RegisterComponent>;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(RegisterComponent);
    await settle();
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
  const type = (selector: string, value: string): void => {
    const input = el().querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };
  const fill = (): void => {
    type('input[type=email]', 'dana@test.rs');
    type('input[autocomplete=name]', 'Dana');
    type('input[type=password]', 'Test12345!');
  };
  const submit = async (): Promise<void> => {
    el().querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    await settle();
  };

  it('links the privacy policy', () => {
    expect(el().querySelector('a[href="/privatnost"]')).not.toBeNull();
  });

  it('does not register until the privacy policy is accepted', async () => {
    fill();
    await submit();
    http.expectNone(REGISTER_URL);
    expect(el().textContent).toContain('prihvatite politiku privatnosti');
  });

  it('sends accept_privacy once the box is ticked', async () => {
    fill();
    el().querySelector<HTMLInputElement>('input[type=checkbox]')!.click();
    await submit();
    const req = http.expectOne({ url: REGISTER_URL, method: 'POST' });
    expect(req.request.body).toEqual(
      expect.objectContaining({ email: 'dana@test.rs', full_name: 'Dana', accept_privacy: true }),
    );
  });
});
