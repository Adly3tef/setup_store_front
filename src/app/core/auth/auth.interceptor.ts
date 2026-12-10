import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

/**
 * - بيضيف Authorization: Bearer <token> لأي طلب رايح لـ API بتاعنا (مش لأي موقع تاني).
 * - لو الباك رجّع 401 على طلب غير تسجيل الدخول، التوكن انتهى فنطلّع المستخدم لصفحة الدخول.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) return next(req);

  const auth = inject(AuthService);
  const token = auth.token();
  const authed = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(authed).pipe(
    catchError((err: unknown) => {
      const isAuthCall = req.url.includes('/auth/');
      if (err instanceof HttpErrorResponse && err.status === 401 && token && !isAuthCall) auth.logout();
      return throwError(() => err);
    }),
  );
};
