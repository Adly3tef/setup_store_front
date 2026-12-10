/**
 * بيصغّر صور Cloudinary وقت العرض (عرض محدد + أحسن صيغة وجودة تلقائي) بدل ما المتصفح ينزّل الأصل الكبير.
 * أي رابط مش من Cloudinary أو فيه تحويلات أصلاً بيرجع زي ما هو.
 */
export function optimizeImage(url: string | null | undefined, width: number): string {
  if (!url) return '';
  const marker = '/image/upload/';
  const i = url.indexOf(marker);
  if (i === -1 || !url.includes('res.cloudinary.com')) return url;
  const rest = url.slice(i + marker.length);
  // لو فيه تحويل موجود (مفيش v123 في الأول) منلمسهوش
  if (!/^v\d+\//.test(rest)) return url;
  return `${url.slice(0, i + marker.length)}f_auto,q_auto,c_limit,w_${Math.round(width)}/${rest}`;
}
