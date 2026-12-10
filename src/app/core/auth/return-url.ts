/** صفحات الدخول نفسها: مينفعش نرجع لها بعد الدخول */
const AUTH_PAGES = ['/login', '/register'];

/**
 * بيرجّع مسار داخلي آمن نوجّه له المستخدم بعد الدخول (من returnUrl في الرابط).
 * بيرفض أي رابط خارجي (https://evil.com أو //evil.com) عشان مايبقاش فيه open redirect.
 */
export function safeReturnUrl(raw: unknown, fallback = '/'): string {
  if (typeof raw !== 'string' || !raw.startsWith('/')) return fallback;
  if (raw.startsWith('//') || raw.startsWith('/\\')) return fallback;
  const path = raw.split(/[?#]/)[0];
  if (AUTH_PAGES.includes(path)) return fallback;
  return raw;
}
