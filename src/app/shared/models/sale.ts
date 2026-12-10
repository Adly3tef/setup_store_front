import { LocalizedText } from './localized-text';

/** بيع من الفرع (نقطة البيع). كل الفلوس بالقرش. */
export type SaleStatus = 'completed' | 'partially_returned' | 'returned';

export interface SaleListItem {
  _id: string;
  saleNumber: string;
  soldAt: string;
  itemsCount: number;
  subtotal: number;
  discount: number;
  total: number;
  returnedTotal: number;
  status: SaleStatus;
  customer?: { name?: string };
  coupon?: { code?: string };
  items: { name: LocalizedText; quantity: number; returnedQty?: number }[];
  /** بتيجي في قوايم الأدمن بس */
  employee?: string;
  employeeName?: string;
}

export interface SaleLine {
  product: string;
  name: LocalizedText;
  sku: string;
  quantity: number;
  returnedQty: number;
  originalPrice: number;
  unitPrice: number;
  lineTotal: number;
  lineDiscount: number;
  lineNet: number;
}

export interface SaleReturn {
  at: string;
  /** للأدمن بس (الموظف مبيشوفش مين سجّل) */
  by?: { _id?: string; name?: string } | string;
  reason: string;
  items: { product: string; quantity: number; amount: number }[];
  amount: number;
}

export interface Sale extends Omit<SaleListItem, 'items' | 'customer' | 'coupon' | 'employee'> {
  employeeName?: string;
  /** عند الأدمن بتيجي populated */
  employee?: string | { _id: string; name: string; email?: string; role?: string; isActive?: boolean };
  items: SaleLine[];
  customer?: { name?: string; phone?: string; email?: string };
  coupon?: { code?: string; amount?: number; discountType?: string; discountValue?: number };
  notes?: string;
  returns?: SaleReturn[];
  returnedTotal: number;
  invoiceEmailStatus?: 'pending' | 'sending' | 'sent' | 'failed';
  invoiceEmailSentAt?: string;
}

export interface SalesTotals { sales: number; pieces: number; amount: number }
