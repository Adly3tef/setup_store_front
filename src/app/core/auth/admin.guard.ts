import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/**
 * بيحمي /admin: لو مش مسجّل → صفحة الدخول (ويرجع بعد الدخول)، ولو مسجّل بس مش أدمن → الرئيسية.
 * canMatch (مش canActivate) عشان كود لوحة التحكم مايتحمّلش أصلاً لغير الأدمن.
 * ده للـ UX بس — الحماية الحقيقية في الباك (allowedTo('admin') على كل endpoint).
 */
export const adminGuard: CanMatchFn = (_route, segments) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isLoggedIn()) {
    const returnUrl = '/' + segments.map((s) => s.path).join('/');
    return router.createUrlTree(['/login'], { queryParams: { returnUrl } });
  }
  return auth.user()?.role === 'admin' ? true : router.createUrlTree(['/']);
};
