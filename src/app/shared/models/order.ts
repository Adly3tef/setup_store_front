import { LocalizedText } from './localized-text';

export type OrderStatus = 'pending' | 'confirmed' | 'processing' | 'out_for_delivery' | 'delivered' | 'cancelled';

/** صورة محفوظة من اللي العميل اشتراه (مبتتغيرش لو المنتج اتعدّل بعدين). الأسعار بالقرش. */
export interface OrderItem {
  product: string;
  name: LocalizedText;
  sku: string;
  image?: string;
  quantity: number;
  originalPrice: number;
  unitPrice: number;
  lineTotal: number;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  governorate: string;
  city: string;
  street: string;
  details?: string;
  landmark?: string;
}

/** طلب زي ما الباك بيرجّعه للعميل (GET/POST /orders). total = subtotal - discount - automaticDiscount.amount + shippingFee. */
export interface Order {
  _id: string;
  orderNumber: string;
  items: OrderItem[];
  shippingAddress: ShippingAddress;
  notes?: string;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  coupon?: { code: string; amount: number };
  /** خصم الدعوة أو "رجعنا لك" (واحد بس). amount بالقرش */
  automaticDiscount?: { kind: 'referral' | 'comeback'; amount: number; discountType?: 'percentage' | 'fixed'; discountValue?: number };
  status: OrderStatus;
  /** الدفع كاش عند الاستلام بس */
  paymentMethod: 'cash_on_delivery';
  paymentStatus: 'unpaid' | 'paid';
  invoiceEmailStatus?: 'pending' | 'sending' | 'sent' | 'failed';
  invoiceEmailSentAt?: string | null;
  invoiceEmailAttempts?: number;
  createdAt: string;
  paidAt?: string;
  deliveredAt?: string;
  cancelledAt?: string;
  /** مين لغى الطلب */
  cancelledBy?: 'customer' | 'admin';
  cancelReason?: string;
}

/** جسم POST /orders */
export interface CheckoutPayload {
  shippingAddress: ShippingAddress;
  notes?: string;
}
