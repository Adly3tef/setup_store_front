/** رابط واتساب من رقم مصري (01012345678 ← https://wa.me/201012345678). بيرجّع null لو الرقم مش واضح. */
export function whatsappUrl(raw: string | undefined): string | null {
  const digits = (raw ?? '').replace(/\D/g, '');
  if (digits.length < 8) return null;
  const intl = digits.startsWith('00') ? digits.slice(2) : digits.startsWith('0') ? `20${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}`;
}

/** نفس رابط واتساب بس برسالة مكتوبة جاهزة (العميل بيضغط إرسال بس). */
export function whatsappUrlWithText(raw: string | undefined, text: string): string | null {
  const base = whatsappUrl(raw);
  return base ? `${base}?text=${encodeURIComponent(text)}` : null;
}

/** بنفتح بس روابط http/https (الأدمن بيكتبها بإيده) */
export function safeUrl(raw: string | undefined): string | null {
  const v = (raw ?? '').trim();
  return /^https?:\/\//i.test(v) ? v : null;
}
