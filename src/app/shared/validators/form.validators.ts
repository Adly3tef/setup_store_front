import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { EG_PHONE_RE, normalizePhone } from '../utils/phone';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** إيميل إجباري */
export function emailRequired(c: AbstractControl): ValidationErrors | null {
  const v = String(c.value ?? '').trim();
  if (!v) return { required: true };
  return EMAIL_RE.test(v) && v.length <= 120 ? null : { pattern: true };
}

/** موبايل مصري (بيقبل +20 كمان) */
export function egPhone(c: AbstractControl): ValidationErrors | null {
  const v = String(c.value ?? '').trim();
  if (!v) return { required: true };
  return EG_PHONE_RE.test(normalizePhone(v)) ? null : { pattern: true };
}

/** القيمة لازم تطابق حقل تاني في نفس الفورم (مثلاً تأكيد كلمة المرور) */
export function matchesField(otherName: string): ValidatorFn {
  return (c) => {
    const other = c.parent?.get(otherName)?.value ?? '';
    return c.value && c.value !== other ? { mismatch: true } : null;
  };
}
