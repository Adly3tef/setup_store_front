import { ProductSort } from '../products.service';

/** نوع الصفحة: كل المنتجات / قسم / العروض / نتايج بحث. نفس الكمبوننت بيخدمهم كلهم. */
export type ListKind = 'all' | 'category' | 'offers' | 'featured' | 'search';

/** عدد المنتجات في الصفحة (الباك بيقبل لحد 50) */
export const PRODUCTS_PAGE_SIZE = 12;

export const DEFAULT_SORT: ProductSort = 'newest';

export const SORT_OPTIONS: readonly { value: ProductSort; label: string }[] = [
  { value: 'newest', label: 'الأحدث' },
  { value: 'price_asc', label: 'السعر: الأقل أولاً' },
  { value: 'price_desc', label: 'السعر: الأعلى أولاً' },
  { value: 'name', label: 'الاسم' },
];

/** نصوص الصفحات الثابتة (اسم القسم بيجي من الباك) */
export const LIST_TEXT = {
  all: 'كل المنتجات',
  offers: 'العروض والخصومات',
  featured: 'العناصر المميزة',
  searchTitle: (q: string) => `نتائج البحث عن "${q}"`,
  searchPrompt: 'اكتب كلمة في خانة البحث عشان نعرضلك النتايج.',
  categoryNotFound: 'القسم ده غير موجود',
  fallbackCategoryTitle: 'المنتجات',
  empty: 'مفيش منتجات مطابقة دلوقتي.',
  emptyFiltered: 'مفيش منتجات مطابقة للفلاتر دي. جرّب تغيّرها أو تمسحها.',
  error: 'حصلت مشكلة في تحميل المنتجات.',
  priceInvalid: 'اكتب أرقام صحيحة في خانتي السعر.',
  priceOrder: 'أقل سعر لازم يكون أصغر من أعلى سعر.',
} as const;
