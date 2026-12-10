/** فحص الصور قبل الرفع (نفس قواعد الباك: JPG/PNG/WEBP حتى 5MB) عشان الخطأ يظهر فوراً. */
const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const IMAGE_ACCEPT = OK_TYPES.join(',');

/** رسالة الخطأ لو الملف مش مقبول، أو null لو سليم */
export function checkImage(file: File): string | null {
  if (!OK_TYPES.includes(file.type)) return `«${file.name}»: الصور المقبولة JPG أو PNG أو WEBP بس.`;
  if (file.size > IMAGE_MAX_BYTES) return `«${file.name}»: حجم الصورة أكبر من 5 ميجا.`;
  return null;
}
