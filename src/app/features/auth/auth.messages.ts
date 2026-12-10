import { parseApiError } from '../../core/api/api-error';
import { AuthMode } from './auth-mode';

export type MsgKey = 'name' | 'phone' | 'email' | 'password' | 'confirm' | 'terms' | 'loginPassword';

/** رسائل أخطاء الحقول (required = فاضي، invalid = أي خطأ تاني). لو مفيش required بنستخدم invalid. */
export const FIELD_MESSAGES: Record<MsgKey, { required?: string; invalid: string }> = {
  name: { required: 'اكتب اسمك', invalid: 'الاسم لازم يكون من حرفين لـ 80 حرف' },
  phone: { required: 'اكتب رقم الموبايل', invalid: 'رقم الموبايل مش صحيح (مثال: 01012345678)' },
  email: { required: 'اكتب الإيميل', invalid: 'الإيميل مش صحيح' },
  password: { required: 'اكتب كلمة المرور', invalid: 'كلمة المرور لازم تكون من 8 لـ 72 حرف' },
  confirm: { required: 'أكّد كلمة المرور', invalid: 'كلمتا المرور غير متطابقتين' },
  terms: { required: 'لازم توافق على الشروط', invalid: 'لازم توافق على الشروط' },
  loginPassword: { required: 'اكتب كلمة المرور', invalid: 'كلمة المرور مش صحيحة' },
};

/** رسائل القيم المكررة (409): الحقل → الرسالة */
const DUPLICATE_MESSAGES: Record<string, string> = {
  phone: 'رقم الموبايل ده مسجّل بالفعل',
  email: 'الإيميل ده مسجّل بالفعل',
};

/** رسالة الحقل بالعربي (الباك بيرجّع رسايل إنجليزي فمبنعرضهاش للمستخدم) */
function fieldMessage(field: string, mode: AuthMode): string | null {
  const key: MsgKey | undefined = field === 'password' && mode === 'login' ? 'loginPassword' : (field as MsgKey);
  return FIELD_MESSAGES[key]?.invalid ?? null;
}

/**
 * أخطاء الحقول اللي الباك رجّعها (حقل → رسالة عربي):
 *  - 400: errors[] من الـ validation
 *  - 409: قيمة مكررة (موبايل/إيميل مسجّل قبل كده)
 * بتتعرض تحت الحقل نفسه مش في رسالة عامة.
 */
export function serverFieldErrors(err: unknown, mode: AuthMode): Record<string, string> {
  const api = parseApiError(err);
  const result: Record<string, string> = {};
  if (!api) return result;

  if (api.duplicateField && DUPLICATE_MESSAGES[api.duplicateField]) {
    result[api.duplicateField] = DUPLICATE_MESSAGES[api.duplicateField];
  }
  if (api.status === 400) {
    for (const e of api.fieldErrors) {
      const message = fieldMessage(e.field, mode);
      if (message) result[e.field] ??= message;
    }
  }
  return result;
}

/** رسالة عامة بالعربي حسب كود الخطأ (بتتعرض لو الخطأ مش مرتبط بحقل معيّن) */
export function serverErrorMessage(err: unknown, mode: AuthMode): string {
  const api = parseApiError(err);
  if (!api) return 'حصلت مشكلة، حاول تاني';

  switch (true) {
    case api.status === 0: return 'تعذّر الاتصال بالسيرفر، اتأكد من الإنترنت وحاول تاني';
    case api.status === 400: return 'البيانات غير صحيحة، راجع الحقول وحاول تاني';
    case api.status === 401: return mode === 'login' ? 'الإيميل أو كلمة المرور غير صحيحة' : 'البيانات غير صحيحة';
    case api.status === 403: return 'الحساب ده موقوف، تواصل مع خدمة العملاء';
    case api.status === 409: return 'رقم الموبايل أو الإيميل مسجّل بالفعل';
    case api.status === 429: return 'محاولات كتير، استنى شوية وحاول تاني';
    case api.status >= 500: return 'السيرفر مش متاح دلوقتي، حاول بعد شوية';
    default: return 'حصلت مشكلة، حاول تاني';
  }
}
