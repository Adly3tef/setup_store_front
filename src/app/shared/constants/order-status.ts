import { OrderStatus } from '../models/order';

/** أسماء حالات الطلب بالعربي (صفحة نجاح الطلب وطلباتي وتفاصيل الطلب). */
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'قيد المراجعة',
  confirmed: 'تم التأكيد',
  processing: 'جاري التجهيز',
  out_for_delivery: 'في الطريق إليك',
  delivered: 'تم التسليم',
  cancelled: 'ملغي',
};

export type StatusTone = 'warn' | 'info' | 'success' | 'danger';

/** لون الشارة لكل حالة */
export const ORDER_STATUS_TONE: Record<OrderStatus, StatusTone> = {
  pending: 'warn',
  confirmed: 'info',
  processing: 'info',
  out_for_delivery: 'info',
  delivered: 'success',
  cancelled: 'danger',
};

/** مراحل الطلب بالترتيب (الملغي برّه المسار ده) */
export const ORDER_STEPS: readonly OrderStatus[] = ['pending', 'confirmed', 'processing', 'out_for_delivery', 'delivered'];

export const PAYMENT_LABELS = {
  cash_on_delivery: 'الدفع كاش عند الاستلام',
} as const;

export const PAYMENT_STATUS_LABELS = { unpaid: 'لم يتم الدفع', paid: 'تم الدفع' } as const;
