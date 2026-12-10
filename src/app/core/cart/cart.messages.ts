/** رسايل أخطاء السلة بالعربي. الباك بيرجّع رسايله بالإنجليزي فبنترجمها هنا حسب النوع. */
export const CART_MESSAGES = {
  outOfStock: 'المنتج غير متوفر حالياً',
  unavailable: 'المنتج ده لم يعد متاحاً، احذفه من السلة',
  notInCart: 'المنتج ده مش موجود في السلة',
  maxQuantity: 'وصلت للحد الأقصى المسموح من المنتج ده',
  cartFull: 'السلة ممتلئة',
  tooMany: 'طلبات كتير، جرّب بعد شوية',
  offline: 'تعذّر الاتصال بالسيرفر، تأكد من الإنترنت',
  addFailed: 'تعذّرت الإضافة للسلة، جرّب تاني',
  updateFailed: 'تعذّر تحديث السلة، جرّب تاني',
  loginRequired: 'سجّل دخولك الأول',
} as const;

/** بيحوّل خطأ نداء السلة لرسالة عربي. fallback = الرسالة لو النوع مش معروف (حسب العملية: إضافة / تعديل) */
export function cartErrorMessage(status: number, serverMessage: string, fallback: string = CART_MESSAGES.addFailed): string {
  if (status === 0) return CART_MESSAGES.offline;
  if (status === 429) return CART_MESSAGES.tooMany;
  if (status === 401) return CART_MESSAGES.loginRequired;
  if (/out of stock/i.test(serverMessage)) return CART_MESSAGES.outOfStock;
  if (/no longer available/i.test(serverMessage)) return CART_MESSAGES.unavailable;
  if (/not in your cart/i.test(serverMessage)) return CART_MESSAGES.notInCart;
  if (/can be ordered|can order up to/i.test(serverMessage)) return CART_MESSAGES.maxQuantity;
  if (/cart is full/i.test(serverMessage)) return CART_MESSAGES.cartFull;
  return fallback;
}

// ===== الكوبون =====

export const COUPON_MESSAGES = {
  invalid: 'كود الكوبون غير صحيح',
  notStarted: 'الكوبون لسه مبدأش',
  expired: 'الكوبون ده انتهت صلاحيته',
  exhausted: 'الكوبون وصل للحد الأقصى من الاستخدام',
  userLimit: 'استخدمت الكوبون ده الحد الأقصى من المرات',
  emptyCart: 'مفيش منتجات متاحة في السلة لتطبيق الكوبون',
  minimum: (egp: number) => `الحد الأدنى للطلب بالكوبون ده ${egp} ج.م`,
  unknown: 'تعذّر تطبيق الكوبون، جرّب تاني',
} as const;

/** بيترجم سبب فشل الكوبون اللي الباك بيحطه في coupon.reason (minOrderValue بالقرش) */
export function couponReasonMessage(reason: string | undefined, minOrderValue?: number): string {
  switch (reason) {
    case 'invalid': return COUPON_MESSAGES.invalid;
    case 'not_started': return COUPON_MESSAGES.notStarted;
    case 'expired': return COUPON_MESSAGES.expired;
    case 'exhausted': return COUPON_MESSAGES.exhausted;
    case 'user_limit_reached': return COUPON_MESSAGES.userLimit;
    case 'empty_cart': return COUPON_MESSAGES.emptyCart;
    case 'below_minimum':
      return minOrderValue != null ? COUPON_MESSAGES.minimum(minOrderValue / 100) : COUPON_MESSAGES.unknown;
    default: return COUPON_MESSAGES.unknown;
  }
}

/** بيحوّل خطأ POST /cart/coupon (الباك بيرجّع الرسالة الإنجليزي بس) لرسالة عربي */
export function couponErrorMessage(status: number, serverMessage: string): string {
  if (status === 0) return CART_MESSAGES.offline;
  if (status === 429) return CART_MESSAGES.tooMany;
  if (status === 401) return CART_MESSAGES.loginRequired;
  if (/not valid/i.test(serverMessage)) return COUPON_MESSAGES.invalid;
  if (/not active yet/i.test(serverMessage)) return COUPON_MESSAGES.notStarted;
  if (/expired/i.test(serverMessage)) return COUPON_MESSAGES.expired;
  if (/usage limit/i.test(serverMessage)) return COUPON_MESSAGES.exhausted;
  if (/maximum number of times/i.test(serverMessage)) return COUPON_MESSAGES.userLimit;
  if (/no available items|cart is empty/i.test(serverMessage)) return COUPON_MESSAGES.emptyCart;
  const min = /minimum order value for this coupon is ([\d.]+) EGP/i.exec(serverMessage);
  if (min) return COUPON_MESSAGES.minimum(Number(min[1]));
  return COUPON_MESSAGES.unknown;
}

// ===== كود الدعوة والخصم التلقائي =====

export const REFERRAL_MESSAGES = {
  invalid: 'كود الدعوة غير صحيح',
  disabled: 'برنامج الدعوات مش متاح دلوقتي',
  notFirstOrder: 'كود الدعوة بيشتغل على أول طلب ليك بس',
  alreadyUsed: 'استخدمت كود دعوة قبل كده',
  ownCode: 'مينفعش تستخدم كود الدعوة بتاعك',
  phoneUsed: 'رقم الموبايل ده خد خصم دعوة قبل كده',
  minimum: (egp: number) => `الحد الأدنى للطلب بخصم الدعوة ${egp} ج.م`,
  unknown: 'تعذّر تطبيق كود الدعوة، جرّب تاني',
} as const;

/** بيترجم سبب فشل كود الدعوة (reason من الباك) */
export function referralReasonMessage(reason: string | undefined, minOrderValue?: number): string {
  switch (reason) {
    case 'invalid': return REFERRAL_MESSAGES.invalid;
    case 'program_disabled': return REFERRAL_MESSAGES.disabled;
    case 'not_first_order': return REFERRAL_MESSAGES.notFirstOrder;
    case 'already_used': return REFERRAL_MESSAGES.alreadyUsed;
    case 'own_code': return REFERRAL_MESSAGES.ownCode;
    case 'phone_used': return REFERRAL_MESSAGES.phoneUsed;
    case 'below_minimum':
      return minOrderValue != null ? REFERRAL_MESSAGES.minimum(minOrderValue / 100) : REFERRAL_MESSAGES.unknown;
    default: return REFERRAL_MESSAGES.unknown;
  }
}

/** بيحوّل خطأ POST /cart/referral (رسالة إنجليزي) لعربي */
export function referralErrorMessage(status: number, serverMessage: string): string {
  if (status === 0) return CART_MESSAGES.offline;
  if (status === 429) return CART_MESSAGES.tooMany;
  if (status === 401) return CART_MESSAGES.loginRequired;
  if (/not valid/i.test(serverMessage)) return REFERRAL_MESSAGES.invalid;
  if (/not available/i.test(serverMessage)) return REFERRAL_MESSAGES.disabled;
  if (/first order/i.test(serverMessage)) return REFERRAL_MESSAGES.notFirstOrder;
  if (/already used/i.test(serverMessage)) return REFERRAL_MESSAGES.alreadyUsed;
  if (/own invitation/i.test(serverMessage)) return REFERRAL_MESSAGES.ownCode;
  if (/already received/i.test(serverMessage)) return REFERRAL_MESSAGES.phoneUsed;
  const min = /minimum order value for the invitation discount is ([\d.]+) EGP/i.exec(serverMessage);
  if (min) return REFERRAL_MESSAGES.minimum(Number(min[1]));
  return REFERRAL_MESSAGES.unknown;
}

/** اسم الخصم التلقائي في أسطر المجموع */
export function automaticDiscountLabel(kind: 'referral' | 'comeback' | undefined): string {
  return kind === 'comeback' ? 'خصم رجعنا لك' : 'خصم الدعوة';
}

/** رسالة عرض "رجعنا لك" حسب حالته */
export function comebackMessage(c: { eligible: boolean; applied: boolean; reason?: string | null; daysLeft?: number | null; minOrderValue?: number }): string | null {
  if (c.applied) return `خصم "رجعنا لك" متطبّق على طلبك. باقي ${c.daysLeft ?? ''} يوم على انتهاء العرض.`.replace('  ', ' ');
  if (c.eligible && c.reason === 'below_minimum' && c.minOrderValue != null) return `زوّد طلبك لحد ${c.minOrderValue / 100} ج.م عشان خصم "رجعنا لك" يتطبّق.`;
  if (c.reason === 'expired') return 'عرض "رجعنا لك" انتهى.';
  return null;
}
