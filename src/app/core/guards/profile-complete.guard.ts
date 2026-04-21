import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const profileCompleteGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.profileComplete()) return true;
  router.navigate(['/moj-nalog'], { queryParams: { requireProfile: '1' } });
  return false;
};
