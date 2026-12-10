import { FitoutStatus, QuotationStatus } from '../models/fitout';

export const FITOUT_STATUS_LABELS: Record<FitoutStatus, string> = {
  draft: 'مسودة',
  pending_review: 'قيد المراجعة',
  under_review: 'جاري الدراسة',
  quotation_sent: 'تم إرسال عرض السعر',
  confirmed: 'تم تأكيد المشروع',
  in_production: 'قيد التنفيذ',
  ready: 'جاهز للتسليم',
  completed: 'مكتمل',
  rejected: 'مرفوض',
  cancelled: 'ملغي',
};

/** لون الشارة (نفس أسماء شارة الطلبات): success أخضر، warn أصفر، danger أحمر، info هادي */
export const FITOUT_STATUS_TONE: Record<FitoutStatus, 'success' | 'warn' | 'danger' | 'info'> = {
  draft: 'info',
  pending_review: 'warn',
  under_review: 'warn',
  quotation_sent: 'warn',
  confirmed: 'success',
  in_production: 'success',
  ready: 'success',
  completed: 'success',
  rejected: 'danger',
  cancelled: 'danger',
};

/** مراحل الطلب بالترتيب (المرفوض والملغي بيعرضوا رسالة بدل المسار) */
export const FITOUT_STEPS: readonly FitoutStatus[] = [
  'pending_review', 'under_review', 'quotation_sent', 'confirmed', 'in_production', 'ready', 'completed',
];

/** العميل يقدر يلغي في الحالات دي بس (الباك بيرفض غير كده بـ 409) */
export const FITOUT_CUSTOMER_CANCELLABLE: readonly FitoutStatus[] = ['pending_review', 'under_review', 'quotation_sent'];

export const QUOTATION_LABELS: Record<QuotationStatus, string> = {
  sent: 'عرض مُرسل',
  accepted: 'عرض مقبول',
  rejected: 'مرفوض',
  superseded: 'تم استبداله بعرض أحدث',
  withdrawn: 'تم سحبه',
  expired: 'انتهت صلاحيته',
};
