export type Strength = 0 | 1 | 2 | 3 | 4;

export const STRENGTH_LABELS = ['', 'ضعيفة', 'مقبولة', 'جيدة', 'قوية'] as const;

export const hasMinLength = (v: string): boolean => v.length >= 8;
export const hasLettersAndDigits = (v: string): boolean => /[a-zA-Z]/.test(v) && /\d/.test(v);

/** 0 = فاضي، من 1 (ضعيفة) لـ 4 (قوية) */
export function passwordStrength(v: string): Strength {
  if (!v) return 0;
  let s = 0;
  if (hasMinLength(v)) s++;
  if (hasLettersAndDigits(v)) s++;
  if (/[A-Z]/.test(v) || /[^\w\s]/.test(v)) s++;
  if (v.length >= 12) s++;
  return Math.max(1, s) as Strength;
}
