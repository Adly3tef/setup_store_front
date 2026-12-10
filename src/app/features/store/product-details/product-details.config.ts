/** نصوص وإعدادات صفحة المنتج (الداتا نفسها من الباك). */

/** لو المخزون أقل من أو يساوي الرقم ده بنقول "باقي N قطع" */
export const LOW_STOCK_THRESHOLD = 5;

/** عدد المنتجات المشابهة */
export const RELATED_LIMIT = 4;

/** الحد الأقصى للكمية لو الباك مبعتش maxQtyPerOrder (نفس افتراضي الباك) */
export const DEFAULT_MAX_QTY = 10;

export const UNIT_LABELS = { mm: 'ملم', cm: 'سم', m: 'م' } as const;

export const DETAILS_TEXT = {
  home: 'الرئيسية',
  inStock: 'متوفر',
  outOfStock: 'غير متوفر حالياً',
  lowStock: (n: number) => `باقي ${n} قطع فقط`,
  quantity: 'الكمية',
  maxQty: (n: number) => `الحد الأقصى ${n} في الطلب الواحد`,
  skuLabel: 'كود المنتج',
  specs: 'المواصفات',
  dimensions: 'الأبعاد',
  materials: 'الخامات',
  finishes: 'التشطيبات',
  components: 'محتويات المنتج',
  sectors: 'مناسب لـ',
  related: 'منتجات مشابهة',
  notFound: 'المنتج ده مش موجود أو اتشال من المتجر.',
  error: 'حصلت مشكلة في تحميل المنتج.',
} as const;
