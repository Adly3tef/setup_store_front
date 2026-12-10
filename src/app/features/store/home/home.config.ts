import { STORE_PATHS } from '../store-paths';

/** نصوص وحدود أقسام الصفحة الرئيسية (الداتا نفسها من الباك). عدّل هنا. */

export const HOME_CATEGORIES = {
  title: 'تسوق حسب القسم',
  allPath: STORE_PATHS.store,
  /** أقصى عدد أقسام بتظهر (الباقي من "عرض الكل") */
  limit: 5, // شبكة بينتو: كارت كبير + 4
} as const;

export const HOME_SECTORS = {
  title: 'جهّز منشأتك حسب نشاطها',
  /** القطاع بيفتح /fitout/<slug> */
  path: STORE_PATHS.fitout,
  limit: 6,
} as const;

export const HOME_OFFERS = {
  title: 'العروض والخصومات',
  allPath: STORE_PATHS.offers,
  limit: 4,
} as const;

export const HOME_FEATURED = {
  title: 'العناصر المميزة',
  subtitle: 'اختيارات فريقنا من أفضل منتجاتنا',
  allPath: STORE_PATHS.featured,
  /** أقصى عدد بيظهر في الرئيسية (الباقي من "عرض الكل") */
  limit: 8,
} as const;

/** نص "عرض الكل" المشترك */
export const HOME_VIEW_ALL = 'عرض الكل';

/** عدد المنتجات اللي بنجيبها مرة واحدة ونبني منها الكروت والصفوف (أقصى حد في الباك 50) */
export const HOME_POOL_SIZE = 48;

export const HOME_ROWS = {
  newTitle: 'وصل حديثاً',
  newCount: 12,
  offersTitle: 'عروض اليوم',
  /** عدد صفوف الأقسام (صف لكل قسم) وأقل عدد منتجات عشان القسم يظهر كصف */
  categoryRows: 3,
  minPerRow: 3,
  perRow: 12,
} as const;

export const HOME_TRUST = [
  { icon: 'truck', title: 'توصيل لحد الباب', text: 'لكل المحافظات' },
  { icon: 'shield', title: 'جودة مضمونة', text: 'خامات مختارة بعناية' },
  { icon: 'tools', title: 'تجهيز منشآت كامل', text: 'من الفكرة للتسليم' },
  { icon: 'chat', title: 'تواصل سريع', text: 'فريقنا بيرد عليك' },
] as const;

export const HOME_VALUES = {
  eyebrow: 'ليه تختارنا',
  title: 'قيمنا',
  subtitle: 'أربع قيم بنمشي عليها في كل قطعة بنصنعها وكل طلب بنسلّمه.',
  items: [
    { icon: 'quality', title: 'الجودة', text: 'بنختار الخامات بعناية ونصنّع بإتقان، عشان القطعة تعيش معاك سنين.' },
    { icon: 'trust', title: 'الأمانة', text: 'سعر واضح ووصف حقيقي للمنتج من غير مفاجآت، وكلمتنا هي اللي بتتنفّذ.' },
    { icon: 'commit', title: 'الالتزام', text: 'بنحترم مواعيد التسليم ونتابع معاك لحد ما طلبك يوصل ويتركّب.' },
    { icon: 'care', title: 'الاهتمام بيك', text: 'فريقنا جنبك قبل الشراء وبعده، ورضاك هو مقياس نجاحنا.' },
  ],
} as const;

export const HOME_STEPS = {
  title: 'ازاي بنجهّز منشأتك؟',
  subtitle: 'أربع خطوات بسيطة من أول طلبك لحد التسليم',
  cta: 'ابدأ طلب التجهيز',
  items: [
    { title: 'قولنا على منشأتك', text: 'اختار نشاطك واملا بيانات بسيطة عن المكان واللي محتاجه.' },
    { title: 'بنتواصل معاك', text: 'فريقنا بيكلمك ويفهم تفاصيل أكتر عن طلبك.' },
    { title: 'عرض سعر واضح', text: 'بتستلم عرض بالسعر والمدة والتفاصيل قبل أي التزام.' },
    { title: 'تنفيذ وتسليم', text: 'بنصنّع وبنسلّم ونتابع معاك لحد ما تستلم.' },
  ],
} as const;
