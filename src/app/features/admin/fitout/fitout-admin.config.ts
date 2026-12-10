import { FitoutStatus } from '../../../shared/models/fitout';
import { ContactOutcome } from '../admin.models';

/** نصوص وإعدادات خاصة بشاشة طلب التجهيز للأدمن. */

export const OUTCOME_LABELS: Record<ContactOutcome, string> = {
  reached: 'تم الرد',
  no_answer: 'لم يرد',
  call_back_later: 'يُعاد الاتصال لاحقاً',
  other: 'أخرى',
};
export const OUTCOMES = (Object.keys(OUTCOME_LABELS) as ContactOutcome[]).map((value) => ({ value, label: OUTCOME_LABELS[value] }));

export const QUOTATION_STATUS_LABELS: Record<string, string> = {
  draft: 'مسودة',
  sent: 'مُرسل — في انتظار رد العميل',
  accepted: 'العميل وافق',
  rejected: 'العميل رفض',
  superseded: 'استُبدل بنسخة أحدث',
  withdrawn: 'تم سحبه',
  expired: 'انتهت صلاحيته',
};

export const QUOTATION_STATUS_TONE: Record<string, '' | 'good' | 'bad' | 'warn'> = {
  draft: '', sent: 'warn', accepted: 'good', rejected: 'bad', superseded: '', withdrawn: '', expired: 'bad',
};

/** الحالات اللي ينفع فيها: رفض الطلب / إلغاؤه / عروض أسعار جديدة (زي الباك) */
export const REJECTABLE: readonly FitoutStatus[] = ['pending_review', 'under_review', 'quotation_sent'];
export const CANCELLABLE: readonly FitoutStatus[] = ['pending_review', 'under_review', 'quotation_sent'];
export const QUOTABLE: readonly FitoutStatus[] = ['pending_review', 'under_review', 'quotation_sent'];
export const PAYABLE: readonly FitoutStatus[] = ['confirmed', 'in_production', 'ready', 'completed'];

/** الخطوة اللي بعد كل مرحلة تنفيذ + اسم الزرار */
export const PRODUCTION_NEXT: Partial<Record<FitoutStatus, { to: 'in_production' | 'ready' | 'completed'; label: string }>> = {
  confirmed: { to: 'in_production', label: 'بدء التنفيذ' },
  in_production: { to: 'ready', label: 'جاهز للتسليم' },
  ready: { to: 'completed', label: 'تم الإكمال' },
};

/** تحويل جنيه (من الفورم) لقرش (اللي الباك بيستخدمه) من غير مشاكل الكسور العشرية */
export function egpToPiasters(egp: number | string | null | undefined): number {
  return Math.round(Number(egp) * 100);
}
