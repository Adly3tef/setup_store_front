import { parseApiError } from '../../../core/api/api-error';

/** نصوص صفحة استرجاع كلمة المرور ورسايل الأخطاء (الباك بيرد بالإنجليزي فبنترجم هنا). */
export const FORGOT_TEXT = {
  back: 'الرجوع لتسجيل الدخول',
  email: { title: 'نسيت كلمة المرور؟', sub: 'اكتب إيميل حسابك وهنبعتلك كود من 6 أرقام.', label: 'البريد الإلكتروني', submit: 'إرسال الكود', submitting: 'جاري الإرسال...' },
  code: { title: 'اكتب الكود', sub: (email: string) => `بعتنا كود من 6 أرقام على ${email}. صلاحيته 10 دقايق.`, label: 'كود التأكيد', submit: 'تأكيد الكود', submitting: 'جاري التأكيد...', resend: 'إعادة إرسال الكود', resendIn: (s: number) => `إعادة الإرسال بعد ${s} ثانية`, resent: 'بعتنا كود جديد.', wrongEmail: 'تغيير الإيميل' },
  password: { title: 'كلمة مرور جديدة', sub: 'اختار كلمة مرور جديدة لحسابك.', next: 'كلمة المرور الجديدة', confirm: 'تأكيد كلمة المرور', submit: 'حفظ ودخول', submitting: 'جاري الحفظ...', show: 'إظهار كلمة المرور' },
  steps: ['الإيميل', 'الكود', 'كلمة المرور'],
} as const;

export const FORGOT_FIELD_MESSAGES = {
  email: { required: 'اكتب الإيميل', invalid: 'الإيميل مش صحيح' },
  code: { required: 'اكتب الكود', invalid: 'الكود لازم يكون 6 أرقام' },
  newPassword: { required: 'اكتب كلمة المرور الجديدة', invalid: 'كلمة المرور لازم تكون من 8 لـ 72 حرف' },
  confirm: { required: 'أكّد كلمة المرور', invalid: 'كلمتا المرور مش متطابقتين' },
} as const;

export type ForgotStep = 'email' | 'code' | 'password';
export type ForgotFailure = { message: string; restart: boolean };

const OFFLINE = 'تعذّر الاتصال بالسيرفر، تأكد من الإنترنت وحاول تاني.';
const TOO_MANY = 'محاولات كتير، استنى شوية وحاول تاني.';
const UNKNOWN = 'حصلت مشكلة، حاول تاني.';

/** خطأ كل خطوة بالعربي. restart = لازم المستخدم يطلب كود جديد من الأول. */
export function forgotError(step: ForgotStep, err: unknown): ForgotFailure {
  const api = parseApiError(err);
  if (!api || api.status === 0) return { message: OFFLINE, restart: false };

  if (step === 'email') {
    if (api.status === 429) return { message: TOO_MANY, restart: false };
    if (api.status === 500) return { message: 'مقدرناش نبعت الإيميل دلوقتي، حاول بعد شوية.', restart: false };
    return { message: UNKNOWN, restart: false };
  }
  if (step === 'code') {
    if (api.status === 429 && /wrong attempts/i.test(api.message)) return { message: 'جرّبت كود غلط كتير. اطلب كود جديد.', restart: true };
    if (api.status === 429) return { message: TOO_MANY, restart: false };
    if (api.status === 400) return { message: 'الكود غلط أو انتهت صلاحيته.', restart: false };
    return { message: UNKNOWN, restart: false };
  }
  if (api.status === 429) return { message: TOO_MANY, restart: false };
  if (api.status === 400 && /not verified|expired/i.test(api.message)) return { message: 'انتهت صلاحية الكود. اطلب كود جديد.', restart: true };
  if (api.status === 400) return { message: FORGOT_FIELD_MESSAGES.newPassword.invalid, restart: false };
  return { message: UNKNOWN, restart: false };
}
