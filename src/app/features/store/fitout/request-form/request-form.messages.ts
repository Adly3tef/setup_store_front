/** نصوص فورم طلب التجهيز ورسايل الأخطاء (الباك بيرد بالإنجليزي فبنترجم هنا). */

export const FORM_TEXT = {
  title: 'طلب تجهيز',
  draftBadge: 'مسودة',
  loadError: 'حصلت مشكلة في تحميل الطلب.',
  notFound: 'مقدرناش نلاقي الطلب ده.',
  retry: 'إعادة المحاولة',
  back: 'طلبات التجهيز',
  sections: {
    project: 'بيانات المشروع',
    location: 'موقع المشروع',
    space: 'المساحة والأبعاد',
    items: 'المطلوب تجهيزه',
    sector: 'تفاصيل خاصة بالقطاع',
    preferences: 'الميزانية والملاحظات',
    attachments: 'صور ومخططات',
    contact: 'بيانات التواصل',
  },
  labels: {
    projectName: 'اسم المشروع',
    governorate: 'المحافظة',
    city: 'المدينة / المنطقة',
    address: 'العنوان (اختياري)',
    areaSqm: 'المساحة (م²)',
    roomsCount: 'عدد الغرف / الأماكن',
    dimensionsNotes: 'الأبعاد وملاحظات المكان',
    itemName: 'الصنف',
    itemQty: 'الكمية',
    materials: 'الخامات المفضلة',
    colors: 'الألوان',
    finishes: 'التشطيبات',
    expectedBudget: 'الميزانية المتوقعة (جنيه)',
    notes: 'ملاحظات إضافية',
    contactName: 'الاسم',
    contactPhone: 'رقم الموبايل',
    contactEmail: 'الإيميل (اختياري)',
    contactTime: 'أنسب وقت للتواصل',
  },
  hints: {
    items: 'اكتب أي أصناف عارفها (مكاتب، كراسي، رفوف...). لو مش متأكد اكتب وصف في الملاحظات.',
    dimensions: 'مثال: الغرفة الرئيسية 4 × 5 متر',
    budget: 'اختياري، بيساعدنا نقترح الأنسب.',
    contact: 'بيانات التواصل بتتاخد من حسابك وقت إنشاء الطلب، وفريقنا هيتواصل معاك عليها.',
  },
  addItem: 'إضافة صنف',
  removeItem: 'حذف الصنف',
  choose: 'اختار',
  yes: 'نعم',
  save: 'حفظ المسودة',
  saving: 'جاري الحفظ...',
  saved: 'تم حفظ المسودة.',
  submit: 'إرسال الطلب',
  submitting: 'جاري الإرسال...',
  submitHint: 'بعد الإرسال مش هتقدر تعدّل الطلب، لكن فريقنا هيتواصل معاك.',
  deleteDraft: 'حذف المسودة',
  deleteConfirm: 'متأكد إنك عايز تحذف المسودة وكل مرفقاتها؟',
  deleteYes: 'أيوه، احذف',
  deleteNo: 'لا',
  deleting: 'جاري الحذف...',
  fixErrors: 'في حقول ناقصة أو غلط، راجع الحقول المعلّمة بالأحمر.',
  required: 'ده حقل مطلوب',
} as const;

export const FORM_ERRORS = {
  offline: 'تعذّر الاتصال بالسيرفر، تأكد من الإنترنت وحاول تاني.',
  tooMany: 'محاولات كتير، جرّب بعد شوية.',
  unknown: 'حصلت مشكلة، حاول تاني.',
  notDraft: 'الطلب اتبعت قبل كده ومينفعش يتعدّل.',
  sectorGone: 'القطاع ده مبقاش متاح. تواصل معانا.',
  changed: 'الطلب اتغيّر وقت الإرسال، حاول تاني.',
} as const;

/** ترجمة رسالة خطأ حقل جاية من الباك (validator أو فحص القطاع) لعربي */
export function translateFieldError(field: string, message: string): string {
  if (/is required|This field is required|required$/i.test(message) && !/List the items/i.test(message)) return FORM_TEXT.required;
  if (/List the items/i.test(message)) return 'اكتب الأصناف المطلوبة أو وصف في الملاحظات';
  if (/Unknown field/i.test(message)) return 'الحقل ده اتشال من القطاع، حدّث الصفحة';
  if (/Must be a number/i.test(message)) return 'لازم رقم';
  if (/integer|whole number/i.test(message)) return 'لازم رقم صحيح';
  const bound = /(?:Must be|between)\s*(-?\d+(?:\.\d+)?)\s*(or more|or less)?/i.exec(message);
  if (bound && bound[2]) return `القيمة لازم تكون ${bound[1]} ${/more/i.test(bound[2]) ? 'أو أكتر' : 'أو أقل'}`;
  if (/up to (\d+) characters/i.test(message)) return `الحد الأقصى ${/up to (\d+) characters/i.exec(message)![1]} حرف`;
  if (/(\d+) to (\d+) characters/i.test(message)) { const m = /(\d+) to (\d+) characters/i.exec(message)!; return `لازم يكون من ${m[1]} لـ ${m[2]} حرف`; }
  if (/Choose|listed options/i.test(message)) return 'اختار من الاختيارات المتاحة';
  if (/date/i.test(message)) return 'تاريخ غير صحيح';
  if (/phone|mobile/i.test(message)) return 'رقم موبايل مصري غير صحيح (01XXXXXXXXX)';
  if (/email/i.test(message)) return 'الإيميل مش صحيح';
  return 'القيمة غير صحيحة';
}
