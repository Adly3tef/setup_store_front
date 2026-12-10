import { Routes } from '@angular/router';
import { guestGuard } from '../../core/auth/auth.guard';

/**
 * /forgot-password صفحة مستقلة. /login و /register بيشاركوا نفس الـ AuthLayout (الكارت والكرسي) وعشان كده الانتقال بينهم ناعم.
 * الفورم الظاهر بيتحدد من data.mode، والفورمات نفسها في login/ و register/.
 */
export const AUTH_ROUTES: Routes = [
  {
    path: '',
    canActivate: [guestGuard], // المسجّل دخول مالوش لازمة هنا
    loadComponent: () => import('./auth-layout/auth-layout').then((m) => m.AuthLayout),
    children: [
      { path: 'login', data: { mode: 'login' }, children: [] },
      { path: 'register', data: { mode: 'register' }, children: [] },
    ],
  },
  // استرجاع كلمة المرور: صفحة لوحدها من غير الكرسي 3D (3 خطوات جوّاها)
  {
    path: 'forgot-password',
    canActivate: [guestGuard],
    loadComponent: () => import('./forgot-password/forgot-password').then((m) => m.ForgotPassword),
  },
];
