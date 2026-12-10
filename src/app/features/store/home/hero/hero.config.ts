import { STORE_PATHS } from '../../store-paths';

/** نصوص وإعدادات اللافتة الثابتة (الباقي بيجي من البانر نفسه). */

/** الشارة الصغيرة فوق العنوان (مش موجودة في الباك) */
export const HERO_BADGE = 'عرض مميز';

/** نص الزرار الأساسي لو البانر مفيهوش نص */
export const HERO_DEFAULT_BUTTON = 'تسوق الآن';

/** الزرار التاني (ثابت في كل البانرات) */
export const HERO_SECONDARY_CTA = { label: 'جهز منشأتك', path: STORE_PATHS.fitout };

/** مدة ظهور كل صورة (ملي ثانية) لو الإعداد مجاش من الباك أو كان غلط */
export const HERO_DEFAULT_AUTOPLAY_MS = 3000;

/** حدود المدة اللي بنقبلها (عشان قيمة غلط من لوحة التحكم ماتبوّظش اللافتة) */
export const HERO_MIN_AUTOPLAY_MS = 1500;
export const HERO_MAX_AUTOPLAY_MS = 30000;

/** بيتأكد إن المدة رقم سليم وفي الحدود، وإلا بيرجّع المدة الافتراضية */
export function heroInterval(ms: unknown): number {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return HERO_DEFAULT_AUTOPLAY_MS;
  return Math.min(HERO_MAX_AUTOPLAY_MS, Math.max(HERO_MIN_AUTOPLAY_MS, ms));
}

/** أقل مسافة سحب (بالبكسل) عشان تتحسب سحبة بين الصور على الموبايل */
export const HERO_SWIPE_MIN_PX = 50;
