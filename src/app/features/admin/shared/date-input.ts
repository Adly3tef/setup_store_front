/** تحويل بين تاريخ ISO من الباك وقيمة <input type="date"> (بالتوقيت المحلي). */
export function toDateInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** من قيمة input لتاريخ ISO. نهاية اليوم للتواريخ اللي بتنتهي فيها حاجة (آخر يوم للخصم يفضل ساري). */
export function fromDateInput(value: string, endOfDay = false): string | null {
  if (!value) return null;
  const d = new Date(`${value}T${endOfDay ? '23:59:59' : '00:00:00'}`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** نفس الفكرة بس بالوقت (<input type="datetime-local">، بالتوقيت المحلي). */
export function toDateTimeInput(iso: string | null | undefined): string {
  const date = toDateInput(iso);
  if (!date) return '';
  const d = new Date(iso!);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromDateTimeInput(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
