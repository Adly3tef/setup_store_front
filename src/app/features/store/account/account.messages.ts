/** نصوص ورسايل صفحات حسابي (الباك بيرجّع رسايله بالإنجليزي فبنترجمها هنا). */

export const PROFILE_TEXT = {
  title: 'بياناتي',
  name: 'الاسم',
  phone: 'رقم الموبايل',
  email: 'البريد الإلكتروني',
  since: 'عضو منذ',
  passwordTitle: 'تغيير كلمة المرور',
  current: 'كلمة المرور الحالية',
  next: 'كلمة المرور الجديدة',
  nextHint: '8 أحرف أو أرقام على الأقل',
  confirm: 'تأكيد كلمة المرور الجديدة',
  showPasswords: 'إظهار كلمات المرور',
  submit: 'حفظ كلمة المرور',
  submitting: 'جاري الحفظ...',
  success: 'تم تغيير كلمة المرور.',
} as const;

export const PASSWORD_FIELD_MESSAGES = {
  currentPassword: { required: 'اكتب كلمة المرور الحالية', wrong: 'كلمة المرور الحالية غير صحيحة', invalid: 'كلمة المرور الحالية غير صحيحة' },
  newPassword: { required: 'اكتب كلمة المرور الجديدة', invalid: 'كلمة المرور لازم تكون من 8 لـ 72 حرف', same: 'كلمة المرور الجديدة لازم تختلف عن الحالية' },
  confirm: { required: 'أكّد كلمة المرور الجديدة', invalid: 'كلمتا المرور مش متطابقتين' },
} as const;

export const ACCOUNT_ERRORS = {
  tooMany: 'محاولات كتير، جرّب بعد شوية.',
  offline: 'تعذّر الاتصال بالسيرفر، تأكد من الإنترنت وحاول تاني.',
  unknown: 'حصلت مشكلة، حاول تاني.',
} as const;

export const ORDERS_TEXT = {
  title: 'طلباتي',
  all: 'الكل',
  empty: 'لسه معندكش طلبات.',
  emptyFiltered: 'مفيش طلبات بالحالة دي.',
  browse: 'تصفح المنتجات',
  error: 'حصلت مشكلة في تحميل الطلبات.',
  retry: 'إعادة المحاولة',
  details: 'تفاصيل الطلب',
  items: (n: number) => (n === 1 ? 'منتج واحد' : n === 2 ? 'منتجان' : n <= 10 ? `${n} منتجات` : `${n} منتجاً`),
  total: 'الإجمالي',
} as const;

export const DETAILS_TEXT = {
  back: 'الرجوع لطلباتي',
  orderNumber: 'طلب رقم',
  placedAt: 'تاريخ الطلب',
  payment: 'طريقة الدفع',
  paymentStatus: 'حالة الدفع',
  itemsTitle: 'المنتجات',
  addressTitle: 'عنوان الشحن',
  notesTitle: 'ملاحظاتك',
  cancel: 'إلغاء الطلب',
  cancelConfirm: 'متأكد إنك عايز تلغي الطلب؟',
  cancelReason: 'سبب الإلغاء (اختياري)',
  cancelYes: 'أيوه، إلغاء الطلب',
  cancelNo: 'لا، رجوع',
  cancelling: 'جاري الإلغاء...',
  cancelledOn: (date: string) => `اتلغى الطلب بتاريخ ${date}`,
  cancelledByYou: 'اتلغى بطلب منك',
  cancelledByStore: 'اتلغى من المتجر',
  reasonLabel: 'السبب',
  cantCancel: 'لو عايز تعدّل أو تلغي الطلب بعد التأكيد، تواصل معانا.',
  notFound: 'مقدرناش نلاقي الطلب ده.',
  error: 'حصلت مشكلة في تحميل الطلب.',
  retry: 'إعادة المحاولة',
} as const;

export const CANCEL_REASON_MAX = 300;

/** بيحوّل خطأ إلغاء الطلب (الباك بيرد 409 بالإنجليزي) لرسالة عربي */
export function cancelErrorMessage(status: number, serverMessage: string): string {
  if (status === 0) return ACCOUNT_ERRORS.offline;
  if (status === 429) return ACCOUNT_ERRORS.tooMany;
  if (status === 404) return DETAILS_TEXT.notFound;
  if (/paid order/i.test(serverMessage)) return 'مينفعش تلغي طلب اتدفع. تواصل معانا.';
  if (/only cancel an order while it is pending/i.test(serverMessage)) return 'تقدر تلغي الطلب وهو قيد المراجعة بس. تواصل معانا لو محتاج مساعدة.';
  return ACCOUNT_ERRORS.unknown;
}
