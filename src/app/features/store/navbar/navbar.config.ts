import { STORE_PATHS } from '../store-paths';

/**
 * إعدادات الناف بار: النصوص والروابط في مكان واحد.
 * عايز تغيّر اسم رابط؟ عدّل هنا. ومسارات صفحات المتجر نفسها في store-paths.ts.
 */

export interface NavLink {
  label: string;
  path: string;
  /** true = يتفعّل فقط لو الرابط مطابق تماماً (للرئيسية) */
  exact?: boolean;
}

/** الروابط الرئيسية في الصف الأول (صفحات التطبيق نفسه، مش جاية من الباك) */
export const MAIN_LINKS: readonly NavLink[] = [
  { label: 'الرئيسية', path: STORE_PATHS.home, exact: true },
  { label: 'المتجر', path: STORE_PATHS.store },
  { label: 'تجهيز المنشآت', path: STORE_PATHS.fitout },
  { label: 'العروض', path: STORE_PATHS.offers },
  { label: 'تواصل معنا', path: STORE_PATHS.contact },
];

/** الزرار الأخضر المميز */
export const FITOUT_CTA: NavLink = { label: 'جهز منشأتك بإيدك', path: STORE_PATHS.fitout };

/** مسارات الأيقونات والبحث والأقسام */
export const NAV_PATHS = {
  login: STORE_PATHS.login,
  /** لوحة التحكم (feature تانية، فمش بنستورد منها — الرابط بس) */
  admin: '/admin',
  account: STORE_PATHS.account,
  cart: STORE_PATHS.cart,
  search: STORE_PATHS.search,
  category: STORE_PATHS.category,
} as const;
