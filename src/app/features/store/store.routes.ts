import { Routes } from '@angular/router';
import { authGuard } from '../../core/auth/auth.guard';
import { customerGuard } from '../../core/auth/customer.guard';

const productList = () => import('./product-list/product-list').then((m) => m.ProductList);

/** كل صفحات المتجر بتتحط كأبناء للـ StoreShell عشان ياخدوا الناف بار. */
export const STORE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./store-shell/store-shell').then((m) => m.StoreShell),
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./home/home').then((m) => m.Home) },
      // قايمة المنتجات: نفس الكمبوننت والنوع من data.kind (المسارات نفسها في store-paths.ts)
      { path: 'store', loadComponent: productList, data: { kind: 'all' } },
      { path: 'category/:slug', loadComponent: productList, data: { kind: 'category' } },
      { path: 'offers', loadComponent: productList, data: { kind: 'offers' } },
      { path: 'featured', loadComponent: productList, data: { kind: 'featured' } },
      { path: 'search', loadComponent: productList, data: { kind: 'search' } },
      { path: 'product/:slug', loadComponent: () => import('./product-details/product-details').then((m) => m.ProductDetails) },
      { path: 'cart', canActivate: [customerGuard], loadComponent: () => import('./cart/cart').then((m) => m.Cart) },
      // الطلب بيحتاج تسجيل دخول (POST /orders و GET /orders/:id بيشترطوه)
      { path: 'checkout', canActivate: [customerGuard, authGuard], loadComponent: () => import('./checkout/checkout').then((m) => m.Checkout) },
      { path: 'order-success/:id', canActivate: [customerGuard, authGuard], loadComponent: () => import('./order-success/order-success').then((m) => m.OrderSuccess) },
      // تجهيز المنشآت: القطاعات (/fitout)، فورم الطلب (/fitout/request/:id، محمي)، وصفحة قطاع (/fitout/:slug)
      { path: 'fitout', loadComponent: () => import('./fitout/fitout-home/fitout-home').then((m) => m.FitoutHome) },
      { path: 'fitout/request/:id', canActivate: [customerGuard, authGuard], loadComponent: () => import('./fitout/request-form/request-form').then((m) => m.RequestForm) },
      { path: 'fitout/:slug', loadComponent: () => import('./fitout/sector-page/sector-page').then((m) => m.SectorPage) },
      { path: 'reviews', loadComponent: () => import('./reviews/reviews-page').then((m) => m.ReviewsPage) },
      { path: 'contact', loadComponent: () => import('./contact/contact').then((m) => m.Contact) },
      // الشروط والخصوصية: نفس الكمبوننت والنوع من data.kind
      { path: 'terms', loadComponent: () => import('./legal/legal').then((m) => m.Legal), data: { kind: 'terms' } },
      { path: 'privacy', loadComponent: () => import('./legal/legal').then((m) => m.Legal), data: { kind: 'privacy' } },
      // حسابي: بياناتي (/account)، طلباتي (/account/orders)، تفاصيل طلب (/account/orders/:id)
      { path: 'account', canActivate: [authGuard], loadChildren: () => import('./account/account.routes').then((m) => m.ACCOUNT_ROUTES) },
    ],
  },
];
