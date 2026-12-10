import { CartIssue } from '../../../core/cart/cart.models';

/** نصوص صفحة السلة (الأرقام والداتا من الباك). */
export const CART_TEXT = {
  title: 'سلة المشتريات',
  itemsCount: (n: number) => (n === 1 ? 'منتج واحد' : n === 2 ? 'منتجان' : n <= 10 ? `${n} منتجات` : `${n} منتجاً`),
  empty: 'سلتك فاضية',
  emptyHint: 'ضيف منتجات من المتجر وارجع هنا لإتمام الطلب.',
  browse: 'تصفح المنتجات',
  error: 'حصلت مشكلة في تحميل السلة.',
  retry: 'إعادة المحاولة',
  remove: 'حذف',
  clear: 'تفريغ السلة',
  clearConfirm: 'تفريغ السلة بالكامل؟',
  clearYes: 'أيوه، فرّغها',
  clearNo: 'إلغاء',
  unitPrice: 'سعر الوحدة',
  lineTotal: 'الإجمالي',
  fixQuantity: (n: number) => `اضبط الكمية على ${n}`,
} as const;

export const SUMMARY_TEXT = {
  title: 'ملخص الطلب',
  coupon: 'كوبون خصم',
  couponPlaceholder: 'اكتب كود الكوبون',
  couponApply: 'تطبيق',
  couponRemove: 'إزالة الكوبون',
  couponGuest: 'سجّل دخولك عشان تستخدم كوبون خصم.',
  couponGuestLink: 'تسجيل الدخول',
  checkout: 'إتمام الطلب',
  blockedItems: 'في منتجات فيها مشكلة. عدّل الكمية أو احذفها عشان تكمل.',
  blockedCoupon: 'الكوبون مش صالح. أزله أو غيّره عشان تكمل.',
  blockedReferral: 'كود الدعوة مش صالح. أزله أو غيّره عشان تكمل.',
  referral: 'كود دعوة من صاحب ليك',
  referralPlaceholder: 'اكتب كود الدعوة (REF-...)',
  referralRemove: 'إزالة الكود',
  referralApplied: 'خصم الدعوة متطبّق على طلبك.',
  referralNotUsed: 'الكود صالح، لكن خصم تاني أكبر هو اللي اتطبّق (بيتطبّق خصم واحد بس).',
} as const;

/** رسالة كل مشكلة في سطر السلة (maxAllowed = أكبر كمية متاحة) */
export function issueMessage(issue: CartIssue, maxAllowed: number): string {
  switch (issue) {
    case 'unavailable': return 'المنتج ده لم يعد متاحاً. احذفه من السلة عشان تكمل.';
    case 'out_of_stock': return 'المنتج ده نفد من المخزون. احذفه من السلة أو ارجع له بعدين.';
    case 'quantity_exceeds_limit': return `الكمية المطلوبة أكبر من المتاح. أقصى كمية ${maxAllowed}.`;
  }
}
