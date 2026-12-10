import { CART_MESSAGES, couponErrorMessage } from '../../../core/cart/cart.messages';

/** نصوص صفحة إتمام الطلب. الباك بيرجّع رسايله بالإنجليزي فبنترجمها هنا. */
export const CHECKOUT_TEXT = {
  title: 'إتمام الطلب',
  shippingTitle: 'بيانات الشحن',
  notesTitle: 'ملاحظات على الطلب',
  notesHint: '(اختياري)',
  notesPlaceholder: 'أي تفاصيل تساعدنا في التوصيل (مثلاً: مواعيد الاستلام)',
  paymentTitle: 'طريقة الدفع',
  payment: 'الدفع كاش عند الاستلام',
  paymentHint: 'هتدفع المبلغ للمندوب لما الطلب يوصلك.',
  itemsTitle: 'ملخص الطلب',
  submit: 'تأكيد الطلب',
  submitting: 'جاري تأكيد الطلب...',
  optional: '(اختياري)',
  empty: 'سلتك فاضية، ضيف منتجات الأول.',
  browse: 'تصفح المنتجات',
  backToCart: 'الرجوع للسلة',
  blocked: 'في منتجات في السلة فيها مشكلة. راجع السلة وعدّلها قبل ما تكمل.',
  loadError: 'حصلت مشكلة في تحميل السلة.',
  retry: 'إعادة المحاولة',
  reviewCart: 'مراجعة السلة',
} as const;

export const FIELD_LABELS = {
  fullName: 'الاسم بالكامل',
  phone: 'رقم الموبايل',
  governorate: 'المحافظة',
  city: 'المدينة / المنطقة',
  street: 'الشارع ورقم المبنى',
  details: 'تفاصيل إضافية (الدور، الشقة...)',
  landmark: 'علامة مميزة قريبة',
} as const;

export type CheckoutField = keyof typeof FIELD_LABELS | 'notes';

/** رسالة كل حقل: required = لما يكون فاضي، invalid = أي خطأ تاني (طول أو شكل) */
export const FIELD_MESSAGES: Record<CheckoutField, { required?: string; invalid: string }> = {
  fullName: { required: 'اكتب الاسم بالكامل', invalid: 'الاسم لازم يكون من 2 لـ 80 حرف' },
  phone: { required: 'اكتب رقم الموبايل', invalid: 'اكتب رقم موبايل مصري صحيح (01XXXXXXXXX)' },
  governorate: { required: 'اختار المحافظة', invalid: 'اختار المحافظة' },
  city: { required: 'اكتب المدينة أو المنطقة', invalid: 'المدينة لازم تكون من 2 لـ 50 حرف' },
  street: { required: 'اكتب الشارع ورقم المبنى', invalid: 'العنوان لازم يكون من 2 لـ 150 حرف' },
  details: { invalid: 'التفاصيل لازم تكون أقل من 200 حرف' },
  landmark: { invalid: 'العلامة المميزة لازم تكون أقل من 100 حرف' },
  notes: { invalid: 'الملاحظات لازم تكون أقل من 500 حرف' },
};

export const NOTES_MAX = 500;


export const ORDER_MESSAGES = {
  cartChanged: 'بعض المنتجات في سلتك لم تعد متاحة بالكمية المطلوبة. راجع السلة وحاول تاني.',
  emptyCart: 'سلتك فاضية.',
  tooMany: 'عدد محاولات الطلب كبير، جرّب بعد شوية.',
  offline: 'تعذّر الاتصال بالسيرفر، تأكد من الإنترنت وحاول تاني.',
  unknown: 'تعذّر إتمام الطلب، حاول تاني.',
} as const;

export interface OrderError {
  message: string;
  /** السلة اتغيّرت: نعرض رابط لمراجعتها */
  cartChanged: boolean;
}

/** بيحوّل خطأ POST /orders (غير أخطاء الحقول) لرسالة عربي */
export function orderError(status: number, serverMessage: string): OrderError {
  if (status === 0) return { message: ORDER_MESSAGES.offline, cartChanged: false };
  if (status === 429) return { message: ORDER_MESSAGES.tooMany, cartChanged: false };
  if (status === 409 || /no longer available|not available in this quantity/i.test(serverMessage)) {
    return { message: ORDER_MESSAGES.cartChanged, cartChanged: true };
  }
  if (/cart is empty/i.test(serverMessage)) return { message: ORDER_MESSAGES.emptyCart, cartChanged: false };
  if (/invitation code/i.test(serverMessage)) return { message: 'كود الدعوة مش صالح. ارجع للسلة وأزله أو غيّره.', cartChanged: true };
  if (/coupon/i.test(serverMessage)) return { message: couponErrorMessage(status, serverMessage), cartChanged: true };
  if (status === 401) return { message: CART_MESSAGES.loginRequired, cartChanged: false };
  return { message: ORDER_MESSAGES.unknown, cartChanged: false };
}
