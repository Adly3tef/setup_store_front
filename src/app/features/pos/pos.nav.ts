import { AdminNavItem } from '../admin/admin.nav';
import { POS_PATHS } from './pos-paths';

export const POS_NAV: readonly AdminNavItem[] = [
  { label: 'الرئيسية', path: POS_PATHS.home, icon: 'i-dash', exact: true },
  { label: 'بيع جديد', path: POS_PATHS.newSale, icon: 'i-cart' },
  { label: 'مبيعاتي', path: POS_PATHS.sales, icon: 'i-list' },
];
