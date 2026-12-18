import { ADMIN_PATHS } from './admin-paths';

export interface AdminNavItem {
  label: string;
  path: string;
  /** id الأيقونة في icon-sprite */
  icon: string;
  /** true = الرابط يتفعّل بس لو المسار مطابق تماماً (للوحة الرئيسية) */
  exact?: boolean;
}

/** عناصر القايمة الجانبية. لإضافة قسم جديد: ضيف هنا + route في admin.routes.ts. */
export const ADMIN_NAV: readonly AdminNavItem[] = [
  { label: 'الرئيسية', path: ADMIN_PATHS.dashboard, icon: 'i-dash', exact: true },
  { label: 'الطلبات', path: ADMIN_PATHS.orders, icon: 'i-list' },
  { label: 'طلبات التجهيز', path: ADMIN_PATHS.fitout, icon: 'i-tools' },
  { label: 'المنتجات', path: ADMIN_PATHS.products, icon: 'i-box' },
  { label: 'الأقسام', path: ADMIN_PATHS.categories, icon: 'i-tag' },
  { label: 'القطاعات', path: ADMIN_PATHS.sectors, icon: 'i-store' },
  { label: 'البانرات', path: ADMIN_PATHS.banners, icon: 'i-store' },
  { label: 'الكوبونات', path: ADMIN_PATHS.coupons, icon: 'i-tag' },
  { label: 'المبيعات (الفرع)', path: ADMIN_PATHS.sales, icon: 'i-cart' },
  { label: 'الموظفين', path: ADMIN_PATHS.employees, icon: 'i-users' },
  { label: 'التقارير', path: ADMIN_PATHS.reports, icon: 'i-dash' },
  { label: 'المخزون المنخفض', path: ADMIN_PATHS.lowStock, icon: 'i-box' },
  { label: 'الإشعارات', path: ADMIN_PATHS.notifications, icon: 'i-bell' },
  { label: 'التقييمات', path: ADMIN_PATHS.reviews, icon: 'i-tag' },
  { label: 'أسئلة الشات بوت', path: ADMIN_PATHS.chatbot, icon: 'i-list' },
  { label: 'الدعوات', path: ADMIN_PATHS.referrals, icon: 'i-users' },
  { label: 'عروض العودة', path: ADMIN_PATHS.comebackUses, icon: 'i-tag' },
  { label: 'إعدادات الدعوات والعودة', path: ADMIN_PATHS.growthSettings, icon: 'i-gear' },
  { label: 'العملاء', path: ADMIN_PATHS.users, icon: 'i-users' },
  { label: 'باركود المنصة', path: ADMIN_PATHS.qr, icon: 'i-tag' },
  { label: 'الإعدادات', path: ADMIN_PATHS.settings, icon: 'i-gear' },
  { label: 'سجل العمليات', path: ADMIN_PATHS.audit, icon: 'i-logs' },
];
