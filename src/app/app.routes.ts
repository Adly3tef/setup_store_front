import { Routes } from '@angular/router';
import { adminGuard } from './core/auth/admin.guard';
import { employeeGuard } from './core/auth/employee.guard';

/**
 * الراوتر الرئيسي: كل feature له ملف routes خاص بيه بيتحمّل lazy.
 * لإضافة قسم جديد (مثلاً المنتجات):
 *   { path: 'products', loadChildren: () => import('./features/products/products.routes').then(m => m.PRODUCTS_ROUTES) }
 * ولحماية قسم بتسجيل الدخول ضيف canActivate: [authGuard] (من core/auth/auth.guard).
 *
 * مهم: المتجر لازم يتحط الأول. لو auth اتحط قبله، الراوتر هيقبله على الرابط الفاضي `/`
 * وهيفتح صفحة الدخول بدل الرئيسية.
 */
export const routes: Routes = [
  // لوحة التحكم: canMatch عشان الكود مايتحمّلش لغير الأدمن (لازم قبل المتجر لأن المتجر بيمسك '')
  { path: 'pos', canMatch: [employeeGuard], loadChildren: () => import('./features/pos/pos.routes').then((m) => m.POS_ROUTES) },
  { path: 'admin', canMatch: [adminGuard], loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES) },
  // صفحات المتجر (فيها الناف بار) — `/` بتفتح الرئيسية
  { path: '', loadChildren: () => import('./features/store/store.routes').then((m) => m.STORE_ROUTES) },
  // /login و /register
  { path: '', loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES) },
  // أي رابط تاني: صفحة 404 جوّا إطار المتجر
  { path: '**', loadChildren: () => import('./features/store/not-found/not-found.routes').then((m) => m.NOT_FOUND_ROUTES) },
];
