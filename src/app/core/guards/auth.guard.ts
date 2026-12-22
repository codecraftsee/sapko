import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/** Sends logged-out visitors to the login page, remembering where they were going. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  if (auth.accessToken) return true;
  return inject(Router).createUrlTree(['/prijava'], { queryParams: { returnUrl: state.url } });
};

/** A same-site path to return to after login; anything else (absent, external, `//host`) falls back to home. */
export const safeReturnUrl = (value: string | null | undefined): string => {
  return value && value.startsWith('/') && !value.startsWith('//') ? value : '/';
};
