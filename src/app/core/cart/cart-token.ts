/** توكن سلة الزائر (الباك بيستلمه في هيدر x-cart-token). بنحفظه في localStorage عشان السلة تفضل بعد إغلاق المتصفح. */
export const CART_TOKEN_HEADER = 'x-cart-token';
const KEY = 'cart.token';

// نفس الأمان بتاع auth: لو التخزين مانع (وضع خاص) بنكمّل من غير ما نكسر الصفحة
export function readCartToken(): string | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY); } catch { return null; }
}

export function writeCartToken(token: string): void {
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, token); } catch { /* تجاهل */ }
}

/** بيمسح توكن الزائر (بعد دمج سلته في سلة الحساب الباك بيمسحها) */
export function clearCartToken(): void {
  try { if (typeof localStorage !== 'undefined') localStorage.removeItem(KEY); } catch { /* تجاهل */ }
}
