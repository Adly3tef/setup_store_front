import { ORDER_STATUS_LABELS } from '../../../shared/constants/order-status';
import { formatEgp } from '../../../shared/utils/money';
import { AuditEntry } from '../admin.models';

/** بنحوّل مسار الـ API لجملة عربي مفهومة: "عدّل منتج" بدل "PATCH /api/products/:id". */
const ACTIONS: [string, RegExp, string][] = [
  ['POST', /^\/orders\/admin\/:id\/collect-payment$/, 'أكّد استلام الدفع لطلب'],
  ['PATCH', /^\/orders\/admin\/:id\/status$/, 'غيّر حالة طلب'],
  ['POST', /^\/orders\/admin\/:id\/cancel$/, 'لغى طلب'],
  ['POST', /^\/orders\/admin\/:id\/invoice\/resend$/, 'أعاد إرسال فاتورة طلب'],
  ['POST', /^\/admin\/sales\/:id\/returns$/, 'سجّل مرتجع على بيع من المحل'],
  ['POST', /^\/admin\/sales\/:id\/invoice\/resend$/, 'أعاد إرسال فاتورة بيع من المحل'],
  ['POST', /^\/employee\/sales$/, 'سجّل بيع من المحل'],
  ['POST', /^\/employee\/sales\/:id\/invoice\/resend$/, 'أعاد إرسال فاتورة بيع من المحل'],
  ['POST', /^\/admin\/reviews\/:id\/restore$/, 'رجّع تقييم كان مخفي'],
  ['DELETE', /^\/admin\/reviews\/:id$/, 'أخفى تقييم'],
  ['DELETE', /^\/admin\/reviews\/:id\/permanent$/, 'حذف تقييم نهائيًا'],
  ['DELETE', /^\/admin\/reviews$/, 'حذف كل التقييمات'],
  ['DELETE', /^\/admin\/orders\/:id$/, 'حذف طلب نهائيًا'],
  ['DELETE', /^\/admin\/orders$/, 'حذف كل الطلبات'],
  ['DELETE', /^\/admin\/sales\/:id$/, 'حذف عملية بيع من المحل'],
  ['DELETE', /^\/admin\/sales$/, 'حذف كل مبيعات المحل'],
  ['DELETE', /^\/admin\/referrals\/:id$/, 'حذف سجل إحالة'],
  ['DELETE', /^\/admin\/referrals$/, 'حذف كل سجلات الإحالة'],
  ['DELETE', /^\/admin\/referral-profiles\/:userId$/, 'مسح سجل مُحيل'],
  ['DELETE', /^\/admin\/referral-profiles$/, 'مسح سجل كل المُحيلين'],
  ['DELETE', /^\/admin\/comeback-uses\/:id$/, 'حذف عرض عودة'],
  ['DELETE', /^\/admin\/comeback-uses$/, 'حذف كل عروض العودة'],
  ['DELETE', /^\/admin\/audit-logs\/:id$/, 'حذف عملية من السجل'],
  ['DELETE', /^\/admin\/audit-logs$/, 'حذف كل سجل العمليات'],
  ['DELETE', /^\/admin\/users\/:id$/, 'حذف حساب عميل'],
  ['POST', /^\/employee\/sales\/:id\/returns$/, 'سجّل مرتجع على بيع من المحل'],
  ['DELETE', /^\/employee\/sales\/:id$/, 'حذف عملية بيع من مبيعاته'],
  ['DELETE', /^\/employee\/sales$/, 'حذف كل مبيعاته'],
  ['DELETE', /^\/admin\/chatbot\/unanswered\/:id$/, 'مسح سؤال من أسئلة الشات'],
  ['PATCH', /^\/admin\/referral-settings$/, 'عدّل إعدادات برنامج الدعوات'],
  ['PATCH', /^\/admin\/comeback-settings$/, 'عدّل إعدادات خصم العودة'],
  ['POST', /^\/admin\/referrals\/:id\/reject$/, 'رفض مكافأة دعوة'],
  ['POST', /^\/admin\/notifications/, 'عدّل حالة الإشعارات'],
  ['POST', /^\/users\/:id\/make-employee$/, 'حوّل عميل لموظف'],
  ['POST', /^\/users\/:id\/remove-employee$/, 'رجّع موظف لعميل عادي'],
  ['PATCH', /^\/users\/:id\/status$/, 'فعّل/أوقف حساب عميل'],
  ['POST', /^\/users\/:id\/reset-password$/, 'عمل إعادة تعيين لكلمة مرور عميل'],
  ['PATCH', /^\/products\/:id\/stock$/, 'عدّل مخزون منتج'],
  ['PATCH', /^\/products\/:id\/low-stock-threshold$/, 'عدّل حد تنبيه المخزون لمنتج'],
  ['POST', /^\/products\/:id\/images$/, 'أضاف صور لمنتج'],
  ['DELETE', /^\/products\/:id\/images\/:imageId$/, 'مسح صورة من منتج'],
  ['PATCH', /^\/products\/:id\/images\/:imageId\/main$/, 'غيّر الصورة الرئيسية لمنتج'],
  ['POST', /^\/products\/category\/:id\/adjust-prices$/, 'عدّل أسعار كل منتجات قسم'],
  ['POST', /^\/products$/, 'أضاف منتج جديد'],
  ['PATCH', /^\/products\/:id$/, 'عدّل بيانات منتج'],
  ['DELETE', /^\/products\/:id$/, 'مسح منتج'],
  ['POST', /^\/fitout-requests\/admin\/:id\/start-review$/, 'بدأ مراجعة طلب تجهيز'],
  ['POST', /^\/fitout-requests\/admin\/:id\/contact-notes$/, 'أضاف ملاحظة تواصل على طلب تجهيز'],
  ['POST', /^\/fitout-requests\/admin\/:id\/reject$/, 'رفض طلب تجهيز'],
  ['POST', /^\/fitout-requests\/admin\/:id\/cancel$/, 'لغى طلب تجهيز'],
  ['POST', /^\/fitout-requests\/admin\/:id\/quotations$/, 'أنشأ عرض سعر لطلب تجهيز'],
  ['POST', /^\/fitout-requests\/admin\/:id\/confirm$/, 'أكّد طلب تجهيز'],
  ['POST', /^\/fitout-requests\/admin\/:id\/production$/, 'حدّث مرحلة تنفيذ طلب تجهيز'],
  ['POST', /^\/fitout-requests\/admin\/:id\/payments$/, 'سجّل دفعة على طلب تجهيز'],
  ['POST', /^\/quotations\/:id\/send$/, 'بعت عرض سعر للعميل'],
  ['POST', /^\/quotations\/:id\/withdraw$/, 'سحب عرض سعر'],
  ['PATCH', /^\/quotations\/:id$/, 'عدّل عرض سعر'],
  ['DELETE', /^\/quotations\/:id$/, 'مسح عرض سعر'],
  ['PATCH', /^\/(categories|sectors|banners)\/reorder$/, 'غيّر ترتيب'],
  ['POST', /^\/(categories|sectors|banners)$/, 'أضاف'],
  ['PATCH', /^\/(categories|sectors|banners)\/:id$/, 'عدّل'],
  ['DELETE', /^\/(categories|sectors|banners)\/:id$/, 'مسح'],
  ['POST', /^\/(categories|banners)\/:id\/image$/, 'غيّر صورة'],
  ['DELETE', /^\/(categories|sectors)\/:id\/image$/, 'مسح صورة'],
  ['POST', /^\/coupons$/, 'أضاف كوبون'],
  ['PATCH', /^\/coupons\/:id$/, 'عدّل كوبون'],
  ['DELETE', /^\/coupons\/:id$/, 'مسح كوبون'],
  ['PATCH', /^\/settings$/, 'عدّل إعدادات المتجر'],
  ['POST', /^\/settings\/logo$/, 'غيّر لوجو المتجر'],
  ['DELETE', /^\/settings\/logo$/, 'مسح لوجو المتجر'],
];

const NOUN: Record<string, string> = { categories: 'قسم', sectors: 'قطاع', banners: 'بانر' };

/** الجملة اللي بتظهر في الصف. لو معرفناش المسار بنرجّع وصف عام بدل ما نعرض كود. */
export function describeAudit(e: AuditEntry): string {
  const path = e.route.replace(/^\/api/, '');
  const hit = ACTIONS.find(([m, re]) => (m === e.method || (m === 'PATCH' && e.method === 'PUT')) && re.test(path));
  if (!hit) return { POST: 'أضاف', PUT: 'عدّل', PATCH: 'عدّل', DELETE: 'مسح' }[e.method] + ' بيانات';
  const noun = NOUN[path.split('/')[1]];
  return noun ? `${hit[2]} ${noun}` : hit[2];
}

const FIELDS: Record<string, string> = {
  isActive: 'التفعيل', stock: 'المخزون', change: 'التغيير في المخزون', status: 'الحالة', isFeatured: 'مميّز', amount: 'المبلغ',
};
const STATUS: Record<string, string> = { ...ORDER_STATUS_LABELS, active: 'مفعّل', inactive: 'متوقف', draft: 'مسودة', archived: 'مؤرشف' };

/** تفاصيل مفهومة بس للقيم المعروفة؛ أي حاجة تانية بتفضل في "تفاصيل تقنية". */
export function friendlyValues(e: AuditEntry): { label: string; value: string }[] {
  const out: { label: string; value: string }[] = [];
  for (const [k, v] of Object.entries(e.values ?? {})) {
    const label = FIELDS[k];
    if (!label) continue;
    let value: string;
    if (typeof v === 'boolean') value = v ? 'أيوه' : 'لأ';
    else if (k === 'status' && typeof v === 'string') value = STATUS[v] ?? v;
    else if (k === 'amount' && typeof v === 'number') value = formatEgp(v);
    else value = String(v);
    out.push({ label, value });
  }
  return out;
}

export const ROLE_LABEL: Record<string, string> = { admin: 'أدمن', employee: 'موظف' };
