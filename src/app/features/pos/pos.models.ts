import { LocalizedText } from '../../shared/models/localized-text';
import { SaleListItem, SalesTotals } from '../../shared/models/sale';
import { Page } from '../admin/admin.models';

export type { Sale, SaleLine, SaleListItem, SaleReturn, SalesTotals, SaleStatus } from '../../shared/models/sale';

export interface PosProduct {
  _id: string;
  name: LocalizedText;
  sku: string;
  category?: { _id: string; name: LocalizedText; slug: string };
  image: string | null;
  originalPrice: number;
  /** السعر اللي البيع هيستخدمه (بعد الخصم لو فيه) */
  unitPrice: number;
  hasActiveDiscount: boolean;
  stock: number;
}

export interface PosDashboard {
  employee: { name: string };
  allTime: SalesTotals;
  period: SalesTotals & { days: number; from: string; to: string };
  today: SalesTotals & { day: string };
  daily: (SalesTotals & { day: string })[];
  recentSales: SaleListItem[];
}

export interface SalesPage extends Page<SaleListItem> { summary: SalesTotals }

export interface SalePayload {
  items: { productId: string; quantity: number }[];
  couponCode?: string;
  customer?: { name?: string; phone?: string; email?: string };
  notes?: string;
}

