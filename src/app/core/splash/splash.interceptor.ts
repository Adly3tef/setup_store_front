import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SplashService } from './splash.service';

/** بيعدّ طلبات الـ API الشغالة عشان صفحة اللوود تعرف إمتى الداتا رجعت. */
export const splashInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) return next(req);
  // عدّاد الزيارات بيشتغل في الخلفية: مايستناهوش اللوود
  if (req.url === `${environment.apiUrl}/visits`) return next(req);
  const splash = inject(SplashService);
  splash.requestStarted();
  return next(req).pipe(finalize(() => splash.requestEnded()));
};
