import { customerGuard } from '../../../core/auth/customer.guard';
import { Routes } from '@angular/router';

/** صفحات حسابي (محمية بـ authGuard من store.routes.ts). كلها جوه AccountLayout. */
export const ACCOUNT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./account-layout/account-layout').then((m) => m.AccountLayout),
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./profile/profile').then((m) => m.Profile) },
      { path: 'orders', canActivate: [customerGuard], loadComponent: () => import('./orders/orders').then((m) => m.Orders) },
      { path: 'orders/:id', canActivate: [customerGuard], loadComponent: () => import('./order-details/order-details').then((m) => m.OrderDetails) },
      { path: 'notifications', canActivate: [customerGuard], loadComponent: () => import('./notifications/notifications').then((m) => m.Notifications) },
      { path: 'referrals', canActivate: [customerGuard], loadComponent: () => import('./referrals/referrals').then((m) => m.Referrals) },
      { path: 'fitout', canActivate: [customerGuard], loadComponent: () => import('./fitout-requests/fitout-requests').then((m) => m.FitoutRequests) },
      { path: 'fitout/:id', canActivate: [customerGuard], loadComponent: () => import('./fitout-details/fitout-details').then((m) => m.FitoutDetails) },
    ],
  },
];
