import { LocalizedText } from '../../shared/models/localized-text';

/** مشكلة في سطر السلة (الباك بيفحصها كل مرة بنقرا السلة) */
export type CartIssue = 'unavailable' | 'out_of_stock' | 'quantity_exceeds_limit';

/** سطر في السلة. الأسعار بالقرش. */
export interface CartItem {
  productId: string;
  name: LocalizedText;
  slug: string;
  sku: string;
  image: string | null;
  quantity: number;
  /** السعر الأصلي للوحدة */
  originalPrice: number;
  /** اللي العميل بيدفعه للوحدة (بعد الخصم لو ساري) */
  unitPrice: number;
  /** 0 لو السطر فيه مشكلة (مبيتحسبش) */
  lineTotal: number;
  stock: number;
  /** أكبر كمية ينفع تتطلب دلوقتي */
  maxAllowed: number;
  available: boolean;
  issue: CartIssue | null;
}

/** الكوبون المطبّق على السلة. لو valid=false فيه reason و message */
export interface CartCoupon {
  code: string;
  valid: boolean;
  discount: number;
  discountType?: 'percentage' | 'fixed';
  discountValue?: number;
  reason?: string;
  message?: string;
  /** بالقرش (لما السبب below_minimum) */
  minOrderValue?: number;
}

/** الخصم التلقائي: من كود دعوة أو من عرض "رجعنا لك". واحد بس (الأكبر). */
export interface AutomaticDiscount {
  kind: 'referral' | 'comeback';
  /** بالقرش */
  amount: number;
  discountType?: 'percentage' | 'fixed';
  discountValue?: number;
}

/** كود الدعوة اللي العميل كتبه (في خانة لوحده). */
export interface CartReferral {
  code: string;
  valid: boolean;
  applied: boolean;
  amount?: number;
  reason?: string;
  message?: string;
  /** بالقرش (لما السبب below_minimum) */
  minOrderValue?: number;
}

/** عرض العودة بعد طلب اتسلّم. */
export interface CartComeback {
  eligible: boolean;
  applied: boolean;
  reason?: string | null;
  expiresAt?: string;
  daysLeft?: number | null;
  amount?: number;
  minOrderValue?: number;
}

/** رد الباك على أي نداء في /cart. كل الأرقام بالقرش. */
export interface CartView {
  items: CartItem[];
  /** عدد القطع المتاحة (اللي بتظهر على أيقونة السلة) */
  itemsCount: number;
  subtotal: number;
  discount: number;
  /** الخصم التلقائي (دعوة أو عودة) أو null */
  automaticDiscount?: AutomaticDiscount | null;
  /** بعد الكوبون والخصم التلقائي وقبل الشحن */
  total: number;
  coupon: CartCoupon | null;
  referral?: CartReferral | null;
  comeback?: CartComeback | null;
  canCheckout: boolean;
}

/** الزائر غير المسجّل: الباك بيرجّع cartToken مرة واحدة عند إنشاء سلته ولازم نحفظه */
export interface CartApiResponse {
  success: true;
  data: CartView;
  cartToken?: string;
}
