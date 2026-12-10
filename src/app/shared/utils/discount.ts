import { formatEgp } from './money';

/**
 * وصف خصم الباك بالعربي: "5% (بحد أقصى 100 ج.م)" أو "200 ج.م".
 * type: percentage (القيمة نسبة) | fixed (القيمة بالقرش). maxDiscount بالقرش ومش بيتعرض للثابت.
 */
export function describeDiscount(type: 'percentage' | 'fixed', value: number, maxDiscount?: number | null): string {
  if (type === 'fixed') return formatEgp(value);
  return maxDiscount ? `${value}% (بحد أقصى ${formatEgp(maxDiscount)})` : `${value}%`;
}
