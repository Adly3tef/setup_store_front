import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** بيحمي /pos: للموظف (والأدمن بيشوف بس مش بيبيع). الحماية الحقيقية في الباك. */
export const employeeGuard: CanMatchFn = (_route, segments) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isLoggedIn()) {
    const returnUrl = '/' + segments.map((s) => s.path).join('/');
    return router.createUrlTree(['/login'], { queryParams: { returnUrl } });
  }
  return auth.user()?.role === 'employee' ? true : router.createUrlTree(['/']);
};
