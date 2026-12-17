import { Injectable, inject } from '@angular/core';
import { Observable, map, switchMap } from 'rxjs';
import { DirectUploadService } from '../../core/api/direct-upload.service';
import { ApiService } from '../../core/api/api.service';
import { ApiResponse } from '../../core/api/api-response';
import { AdminCategory } from './admin.models';

export interface AdjustPricesPayload {
  /** نوع التعديل: مبلغ ثابت (الافتراضي) أو نسبة مئوية */
  type?: 'fixed' | 'percent';
  /** للنوع fixed، بالقرش: 1000 = 10 ج.م (رقم سالب = تخفيض) */
  amount?: number;
  /** للنوع percent: 10 = زيادة 10%، و -10 = تخفيض 10% */
  percent?: number;
  /** سعر الخصم يتحرك بنفس المبلغ/النسبة (الافتراضي true) */
  includeDiscount?: boolean;
  /** يشمل المنتجات المخفية (الافتراضي true) */
  includeInactive?: boolean;
  /** عدّ بس من غير ما يغيّر حاجة */
  dryRun?: boolean;
}

export interface AdjustPricesResult { matched: number; modified?: number; type?: 'fixed' | 'percent'; amount?: number; percent?: number; dryRun?: boolean }

export interface CategoryPayload {
  name: { ar: string; en?: string };
  slug?: string;
  description?: { ar: string; en?: string };
  sortOrder?: number;
  isActive?: boolean;
  showInNavbar?: boolean;
}

/** أقسام المنتجات للأدمن (/categories). */
@Injectable({ providedIn: 'root' })
export class AdminCategoriesService {
  private readonly api = inject(ApiService);
  private readonly uploader = inject(DirectUploadService);
  private readonly id = encodeURIComponent;

  /** كل الأقسام (المفعّلة وغير المفعّلة) مرتبة بالـ sortOrder */
  list(): Observable<AdminCategory[]> {
    return this.api.get<ApiResponse<AdminCategory[]>>('/categories/admin').pipe(map((r) => r.data));
  }
  create(payload: CategoryPayload): Observable<AdminCategory> {
    return this.api.post<ApiResponse<AdminCategory>>('/categories', payload).pipe(map((r) => r.data));
  }
  update(id: string, payload: Partial<CategoryPayload>): Observable<AdminCategory> {
    return this.api.patch<ApiResponse<AdminCategory>>(`/categories/${this.id(id)}`, payload).pipe(map((r) => r.data));
  }
  remove(id: string): Observable<unknown> {
    return this.api.delete(`/categories/${this.id(id)}`);
  }
  reorder(items: { id: string; sortOrder: number }[]): Observable<unknown> {
    return this.api.patch('/categories/reorder', { items });
  }
  /** زيادة/تخفيض مبلغ ثابت على سعر كل منتجات القسم مرة واحدة */
  adjustPrices(id: string, payload: AdjustPricesPayload): Observable<AdjustPricesResult> {
    return this.api.post<ApiResponse<AdjustPricesResult>>(`/products/category/${this.id(id)}/adjust-prices`, payload).pipe(map((r) => r.data));
  }
  setImage(id: string, file: File): Observable<AdminCategory> {
    return this.uploader.upload('categories', [file]).pipe(
      switchMap((uploads) => this.api.post<ApiResponse<AdminCategory>>(`/categories/${this.id(id)}/image`, { uploads })),
      map((r) => r.data),
    );
  }
  removeImage(id: string): Observable<AdminCategory> {
    return this.api.delete<ApiResponse<AdminCategory>>(`/categories/${this.id(id)}/image`).pipe(map((r) => r.data));
  }
}
