import { AttachmentKind } from '../../../shared/models/fitout';

/** نصوص وإعدادات صفحات "جهّز منشأتك" (عدّل هنا من غير ما تلمس الكمبوننتات). */

export const FITOUT_HOME = {
  title: 'جهّز منشأتك بإيدك',
  subtitle: 'اختار نوع منشأتك، واملا بيانات مشروعك، ونرجعلك بعرض سعر مناسب.',
  sectorsTitle: 'اختار نوع المنشأة',
  empty: 'مفيش قطاعات متاحة دلوقتي.',
  error: 'حصلت مشكلة في تحميل القطاعات.',
  retry: 'إعادة المحاولة',
  myRequests: 'طلبات التجهيز بتاعتي',
  open: 'ابدأ',
} as const;

export const HOW_IT_WORKS: readonly { title: string; text: string }[] = [
  { title: 'املا بيانات المشروع', text: 'المساحة، المطلوب تجهيزه، وصور أو مخطط المكان لو متاح.' },
  { title: 'نراجع طلبك', text: 'فريقنا بيدرس الطلب ويتواصل معاك بالتليفون لو محتاج تفاصيل.' },
  { title: 'عرض سعر ومدة', text: 'بنبعتلك عرض سعر واضح بنطاق الشغل ومدة التنفيذ.' },
  { title: 'تنفيذ وتسليم', text: 'بعد تأكيدك بنبدأ التصنيع ونوصّلك التحديثات لحد التسليم.' },
];

export const SECTOR_PAGE = {
  start: 'ابدأ طلب تجهيز',
  starting: 'جاري التحضير...',
  loginHint: 'لازم تسجّل دخول عشان تبدأ الطلب.',
  productsTitle: 'منتجات مناسبة للقطاع ده',
  noProducts: 'لسه مفيش منتجات مرتبطة بالقطاع ده، تقدر تبدأ طلب مخصّص وفريقنا يساعدك.',
  notFound: 'مقدرناش نلاقي القطاع ده.',
  error: 'حصلت مشكلة في تحميل القطاع.',
  retry: 'إعادة المحاولة',
  back: 'كل القطاعات',
  draftsLimit: 'عندك 5 طلبات غير مكتملة. كمّل واحد منهم أو احذفه الأول.',
  startError: 'تعذّر بدء الطلب، حاول تاني.',
} as const;


export const ATTACHMENT_KINDS: readonly { value: AttachmentKind; label: string }[] = [
  { value: 'space_photo', label: 'صور المكان' },
  { value: 'floor_plan', label: 'مخطط الأرضية' },
  { value: 'drawing', label: 'رسم / مخطط تنفيذي' },
  { value: 'reference', label: 'صور مرجعية' },
  { value: 'other', label: 'أخرى' },
];

/** حدود الرفع زي الباك: JPG/PNG/WEBP لحد 5MB، و PDF/DWG/DXF لحد 10MB، و5 ملفات في المرة و15 في الطلب */
export const UPLOAD_LIMITS = {
  perCall: 5,
  perRequest: 15,
  imageMaxBytes: 5 * 1024 * 1024,
  fileMaxBytes: 10 * 1024 * 1024,
  imageExt: ['jpg', 'jpeg', 'png', 'webp'],
  fileExt: ['pdf', 'dwg', 'dxf'],
} as const;
export const UPLOAD_ACCEPT = '.jpg,.jpeg,.png,.webp,.pdf,.dwg,.dxf';

/** بيفحص ملف قبل الرفع. بيرجّع رسالة الخطأ أو null لو تمام. */
export function checkUploadFile(file: File): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const isImage = (UPLOAD_LIMITS.imageExt as readonly string[]).includes(ext);
  const isFile = (UPLOAD_LIMITS.fileExt as readonly string[]).includes(ext);
  if (!isImage && !isFile) return `${file.name}: نوع الملف غير مدعوم (مسموح: JPG, PNG, WEBP, PDF, DWG, DXF)`;
  const max = isImage ? UPLOAD_LIMITS.imageMaxBytes : UPLOAD_LIMITS.fileMaxBytes;
  if (file.size > max) return `${file.name}: الحجم أكبر من ${max / 1024 / 1024}MB`;
  return null;
}
