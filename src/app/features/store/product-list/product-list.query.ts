import { ParamMap } from '@angular/router';
import { ProductFilter, ProductSort } from '../products.service';
import { DEFAULT_SORT, ListKind, PRODUCTS_PAGE_SIZE, SORT_OPTIONS } from './product-list.config';

/**
 * حالة الصفحة كلها محفوظة في الرابط (?page=2&sort=price_asc&inStock=true&minPrice=500)
 * عشان الرابط يتشارك وزرار الرجوع يشتغل. الأسعار في الرابط بالجنيه، والباك بياخدها بالقرش.
 */
export interface ListQuery {
  kind: ListKind;
  /** slug القسم (لصفحة القسم بس) */
  slug: string | null;
  q: string;
  page: number;
  sort: ProductSort;
  inStock: boolean;
  /** بالجنيه */
  minPrice: number | null;
  maxPrice: number | null;
}

const MAX_Q = 100; // حد الباك لطول البحث

function positiveInt(raw: string | null): number | null {
  const n = Number(raw);
  return raw && Number.isInteger(n) && n >= 1 ? n : null;
}

function price(raw: string | null): number | null {
  if (raw === null || raw.trim() === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** بيقرا الرابط ويرجّع قيم سليمة دايماً (أي قيمة غلط بتتجاهل) */
export function parseListQuery(kind: ListKind, slug: string | null, params: ParamMap): ListQuery {
  const sort = params.get('sort');
  return {
    kind,
    slug,
    q: (params.get('q') ?? '').trim().slice(0, MAX_Q),
    page: positiveInt(params.get('page')) ?? 1,
    sort: SORT_OPTIONS.some((o) => o.value === sort) ? (sort as ProductSort) : DEFAULT_SORT,
    inStock: params.get('inStock') === 'true',
    minPrice: price(params.get('minPrice')),
    maxPrice: price(params.get('maxPrice')),
  };
}

/** بيحوّل حالة الصفحة لباراميترات GET /products */
export function toProductFilter(q: ListQuery): ProductFilter {
  return {
    category: q.kind === 'category' ? (q.slug ?? undefined) : undefined,
    onSale: q.kind === 'offers',
    featured: q.kind === 'featured',
    q: q.kind === 'search' ? q.q : undefined,
    inStock: q.inStock,
    minPrice: q.minPrice === null ? undefined : Math.round(q.minPrice * 100),
    maxPrice: q.maxPrice === null ? undefined : Math.round(q.maxPrice * 100),
    sort: q.sort,
    page: q.page,
    limit: PRODUCTS_PAGE_SIZE,
  };
}

/** نفس الحالة؟ (عشان مانطلبش الباك تاني من غير داعي) */
export function sameQuery(a: ListQuery, b: ListQuery): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
