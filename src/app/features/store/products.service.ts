import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService, QueryParams } from '../../core/api/api.service';
import { ApiPagedResponse, ApiResponse } from '../../core/api/api-response';
import { Product } from '../../shared/models/product';

/** الترتيبات اللي الباك بيقبلها في GET /products */
export type ProductSort = 'newest' | 'price_asc' | 'price_desc' | 'name';

/** فلاتر GET /products. الأسعار بالقرش. أي حقل مش موجود مبيتبعتش. */
export interface ProductFilter {
  /** slug القسم */
  category?: string;
  /** slug قطاع المنشأة (تجهيز المنشآت) */
  sector?: string;
  onSale?: boolean;
  /** المنتجات المميزة (isFeatured) */
  featured?: boolean;
  inStock?: boolean;
  q?: string;
  /** بالقرش */
  minPrice?: number;
  maxPrice?: number;
  sort?: ProductSort;
  page?: number;
  limit?: number;
}

/** نداءات منتجات المتجر للزوار. الكمبوننتات بتنادي الدوال دي بس. */
@Injectable({ providedIn: 'root' })
export class ProductsService {
  private readonly api = inject(ApiService);

  /** قايمة منتجات (نشطة بس) مع ترقيم الصفحات */
  list(filter: ProductFilter): Observable<ApiPagedResponse<Product>> {
    const params: QueryParams = {};
    for (const [key, value] of Object.entries(filter)) {
      if (value !== undefined && value !== '' && value !== false) params[key] = value;
    }
    return this.api.get<ApiPagedResponse<Product>>('/products', params);
  }

  /** منتج واحد بالـ slug (بيرجّع 404 لو مش موجود أو غير ظاهر للزوار) */
  bySlug(slug: string): Observable<Product> {
    return this.api.get<ApiResponse<Product>>(`/products/${encodeURIComponent(slug)}`).pipe(map((res) => res.data));
  }
}
