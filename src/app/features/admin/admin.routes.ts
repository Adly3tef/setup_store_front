import { Routes } from '@angular/router';

/**
 * كل شاشات الأدمن أبناء للـ AdminShell، وكلها lazy.
 * الحماية (adminGuard) على المسار الأب في app.routes.ts.
 * لإضافة شاشة: ضيف route هنا + عنصر في admin.nav.ts + مسار في admin-paths.ts.
 */
export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./shell/admin-shell').then((m) => m.AdminShell),
    children: [
      { path: '', pathMatch: 'full', title: 'الرئيسية | لوحة التحكم', loadComponent: () => import('./dashboard/dashboard').then((m) => m.Dashboard) },
      { path: 'orders', title: 'الطلبات | لوحة التحكم', loadComponent: () => import('./orders/orders-list').then((m) => m.OrdersList) },
      { path: 'orders/:id', title: 'تفاصيل الطلب | لوحة التحكم', loadComponent: () => import('./orders/order-details').then((m) => m.OrderDetails) },
      { path: 'fitout', title: 'طلبات التجهيز | لوحة التحكم', loadComponent: () => import('./fitout/fitout-list').then((m) => m.FitoutList) },
      { path: 'fitout/:id', title: 'طلب تجهيز | لوحة التحكم', loadComponent: () => import('./fitout/fitout-details').then((m) => m.FitoutDetails) },
      { path: 'categories', title: 'الأقسام | لوحة التحكم', loadComponent: () => import('./categories/categories').then((m) => m.Categories) },
      { path: 'products', title: 'المنتجات | لوحة التحكم', loadComponent: () => import('./products/products-list').then((m) => m.ProductsList) },
      { path: 'products/new', title: 'منتج جديد | لوحة التحكم', loadComponent: () => import('./products/product-form').then((m) => m.ProductForm) },
      { path: 'products/:id', title: 'تعديل منتج | لوحة التحكم', loadComponent: () => import('./products/product-form').then((m) => m.ProductForm) },
      { path: 'sectors', title: 'القطاعات | لوحة التحكم', loadComponent: () => import('./sectors/sectors-list').then((m) => m.SectorsList) },
      { path: 'sectors/new', title: 'قطاع جديد | لوحة التحكم', loadComponent: () => import('./sectors/sector-form').then((m) => m.SectorForm) },
      { path: 'sectors/:id', title: 'تعديل قطاع | لوحة التحكم', loadComponent: () => import('./sectors/sector-form').then((m) => m.SectorForm) },
      { path: 'banners', title: 'البانرات | لوحة التحكم', loadComponent: () => import('./banners/banners').then((m) => m.Banners) },
      { path: 'coupons', title: 'الكوبونات | لوحة التحكم', loadComponent: () => import('./coupons/coupons-list').then((m) => m.CouponsList) },
      { path: 'coupons/new', title: 'كوبون جديد | لوحة التحكم', loadComponent: () => import('./coupons/coupon-form').then((m) => m.CouponForm) },
      { path: 'coupons/:id', title: 'تعديل كوبون | لوحة التحكم', loadComponent: () => import('./coupons/coupon-form').then((m) => m.CouponForm) },
      { path: 'users', title: 'العملاء | لوحة التحكم', loadComponent: () => import('./users/users-list').then((m) => m.UsersList) },
      { path: 'users/:id', title: 'عميل | لوحة التحكم', loadComponent: () => import('./users/user-details').then((m) => m.UserDetails) },
      { path: 'notifications', title: 'الإشعارات | لوحة التحكم', loadComponent: () => import('./notifications/notifications').then((m) => m.Notifications) },
      { path: 'low-stock', title: 'المخزون المنخفض | لوحة التحكم', loadComponent: () => import('./notifications/low-stock').then((m) => m.LowStock) },
      { path: 'sales', title: 'مبيعات الفرع | لوحة التحكم', loadComponent: () => import('./sales/sales-list').then((m) => m.AdminSalesList) },
      { path: 'sales/:id', title: 'تفاصيل البيع | لوحة التحكم', loadComponent: () => import('./sales/sale-details').then((m) => m.AdminSaleDetails) },
      { path: 'employees', title: 'الموظفين | لوحة التحكم', loadComponent: () => import('./employees/employees-list').then((m) => m.EmployeesList) },
      { path: 'employees/:id', title: 'مبيعات موظف | لوحة التحكم', loadComponent: () => import('./employees/employee-sales').then((m) => m.EmployeeSales) },
      { path: 'reports', title: 'التقارير | لوحة التحكم', loadComponent: () => import('./reports/reports').then((m) => m.Reports) },
      { path: 'reviews', title: 'التقييمات | لوحة التحكم', loadComponent: () => import('./reviews/reviews-list').then((m) => m.ReviewsList) },
      { path: 'chatbot', title: 'أسئلة الشات بوت | لوحة التحكم', loadComponent: () => import('./chatbot/unanswered').then((m) => m.Unanswered) },
      { path: 'referrals', title: 'الإحالات | لوحة التحكم', loadComponent: () => import('./growth/referrals').then((m) => m.Referrals) },
      { path: 'comeback-uses', title: 'عروض العودة | لوحة التحكم', loadComponent: () => import('./growth/comeback-uses').then((m) => m.ComebackUses) },
      { path: 'growth-settings', title: 'إعدادات الإحالة والعودة | لوحة التحكم', loadComponent: () => import('./growth/growth-settings').then((m) => m.GrowthSettings) },
      { path: 'qr', title: 'باركود المنصة | لوحة التحكم', loadComponent: () => import('./qr/qr-code').then((m) => m.QrCode) },
      { path: 'settings', title: 'الإعدادات | لوحة التحكم', loadComponent: () => import('./settings/settings').then((m) => m.Settings) },
      { path: 'audit', title: 'سجل العمليات | لوحة التحكم', loadComponent: () => import('./audit/audit-log').then((m) => m.AuditLog) },
      { path: '**', redirectTo: '' },
    ],
  },
];
