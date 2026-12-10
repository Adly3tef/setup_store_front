/** "عدد المنتجات" بالعربي: 0 → "لا منتجات"، 1 → "منتج واحد"، 2 → "منتجان"، 3–10 → "5 منتجات"، 11+ → "25 منتجاً". null لو العدد مش رقم. */
export function productsCountLabel(count: number | null | undefined): string | null {
  if (typeof count !== 'number' || !Number.isFinite(count) || count < 0) return null;
  if (count === 0) return 'لا منتجات';
  if (count === 1) return 'منتج واحد';
  if (count === 2) return 'منتجان';
  if (count <= 10) return `${count} منتجات`;
  return `${count} منتجاً`;
}
