const NUMBER = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

/** بيحوّل القرش لجنيه للعرض: 15000 → "150 ج.م" و 15050 → "150.5 ج.م" */
export function formatEgp(piasters: number): string {
  return `${NUMBER.format(piasters / 100)} ج.م`;
}

/** نسبة الخصم (رقم صحيح) من السعر الأصلي والسعر بعد الخصم. 0 لو مفيش خصم. */
export function discountPercent(original: number, current: number): number {
  if (!(original > 0) || !(current < original)) return 0;
  return Math.max(1, Math.round((1 - current / original) * 100));
}
