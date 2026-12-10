import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** صفحات الشراء والطلبات: للعميل والزائر بس. الأدمن بيروح للوحته والموظف لنقطة البيع (الباك بيرجّع 403 ليهم). */
export const customerGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (auth.isAdmin()) return inject(Router).createUrlTree(['/admin']);
  if (auth.isEmployee()) return inject(Router).createUrlTree(['/pos']);
  return true;
};
