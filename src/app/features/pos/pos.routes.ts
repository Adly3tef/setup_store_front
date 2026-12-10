import { Routes } from '@angular/router';
import { POS_NAV } from './pos.nav';

/** نقطة البيع: نفس إطار الأدمن بقايمة الموظف. الحماية (employeeGuard) في app.routes.ts. */
export const POS_ROUTES: Routes = [
  {
    path: '',
    data: { nav: POS_NAV, area: 'نقطة البيع', home: '/pos' },
    loadComponent: () => import('../admin/shell/admin-shell').then((m) => m.AdminShell),
    children: [
      { path: '', pathMatch: 'full', title: 'الرئيسية | نقطة البيع', loadComponent: () => import('./dashboard/pos-dashboard').then((m) => m.PosDashboard) },
      { path: 'new', title: 'بيع جديد | نقطة البيع', loadComponent: () => import('./new-sale/new-sale').then((m) => m.NewSale) },
      { path: 'sales', title: 'مبيعاتي | نقطة البيع', loadComponent: () => import('./sales/sales-list').then((m) => m.SalesList) },
      { path: 'sales/:id', title: 'تفاصيل البيع | نقطة البيع', loadComponent: () => import('./sales/sale-details').then((m) => m.SaleDetails) },
      { path: '**', redirectTo: '' },
    ],
  },
];
