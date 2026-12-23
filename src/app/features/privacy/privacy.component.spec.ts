import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PrivacyComponent } from './privacy.component';

describe('PrivacyComponent', () => {
  it('names the controller and how to reach them', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(PrivacyComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Codecraft Solutions DOO');
    expect(el.querySelector('a[href="mailto:kontakt@sapko.rs"]')).not.toBeNull();
    expect(el.querySelector('a[href="/moj-nalog"]')).not.toBeNull();
  });
});
