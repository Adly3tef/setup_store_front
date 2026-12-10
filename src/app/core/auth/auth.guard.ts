import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/**
 * احمي بيه أي صفحة محتاجة تسجيل دخول: { path: 'orders', canActivate: [authGuard], ... }
 * لو المستخدم مش مسجّل بنوديه لـ /login ونفتكر الصفحة اللي كان رايحلها (returnUrl) يرجع لها بعد الدخول.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  if (inject(AuthService).isLoggedIn()) return true;
  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** للصفحات اللي ملهاش لازمة لو المستخدم مسجّل (/login و /register): بنرجّعه للرئيسية. */
export const guestGuard: CanActivateFn = () =>
  inject(AuthService).isLoggedIn() ? inject(Router).createUrlTree(['/']) : true;
