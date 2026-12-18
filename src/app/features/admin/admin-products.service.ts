import { Injectable, inject } from '@angular/core';
import { Observable, concatMap, from, map, of, switchMap, tap, toArray } from 'rxjs';
import { DirectUploadRef, DirectUploadService } from '../../core/api/direct-upload.service';
import { ApiService, QueryParams } from '../../core/api/api.service';
import { ApiPagedResponse, ApiResponse } from '../../core/api/api-response';
import { UploadedFile } from '../../shared/models/uploaded-file';
import { AdminProduct, AdminSectorRef, Page } from './admin.models';
import { ListQuery } from './shared/list-state';

const PAGE_SIZE = 15;

/** الجسم اللي بيتبعت للباك عند الإنشاء/التعديل (الأسعار بالقرش، والمصفوفات بتتبدّل كلها) */
export type ProductPayload = Record<string, unknown>;
export type ProductImage = UploadedFile & { _id: string };

/** المنتجات للأدمن (/products/admin، والـ CRUD، والمخزون، والصور). */
@Injectable({ providedIn: 'root' })
export class AdminProductsService {
  private readonly api = inject(ApiService);
  private readonly uploader = inject(DirectUploadService);
  private readonly id = encodeURIComponent;

  list(q: ListQuery): Observable<Page<AdminProduct>> {
    const params: QueryParams = { page: q.page, limit: PAGE_SIZE, ...q.filters };
    return this.api.get<ApiPagedResponse<AdminProduct>>('/products/admin', params).pipe(map((r) => ({ items: r.data, meta: r.meta })));
  }
  byId(id: string): Observable<AdminProduct> {
    return this.api.get<ApiResponse<AdminProduct>>(`/products/admin/${this.id(id)}`).pipe(map((r) => r.data));
  }
  create(payload: ProductPayload): Observable<AdminProduct> {
    return this.api.post<ApiResponse<AdminProduct>>('/products', payload).pipe(map((r) => r.data));
  }
  /**
   * إنشاء منتج مع صوره في طلب واحد للـ API: الصور بتترفع لـ Cloudinary الأول (مباشرة من المتصفح عشان حد 4.5MB بتاع Vercel)،
   * وبعدها POST /products واحد فيه بيانات المنتج + مراجع الصور (uploads). أول صورة هي الرئيسية.
   * `cache` بيفتكر اللي اترفع، فلو الحفظ فشل (مثلاً الـ SKU متكرر) ومحاولة تانية مابترفعش الصور من الأول.
   */
  createWithImages(payload: ProductPayload, files: File[], cache: Map<File, DirectUploadRef>): Observable<AdminProduct> {
    const todo = files.filter((f) => !cache.has(f));
    const uploaded$ = todo.length
      ? from(todo).pipe(
          concatMap((file) => this.uploader.upload('products', [file]).pipe(tap(([ref]) => cache.set(file, ref)))),
          toArray(),
        )
      : of([]);
    return uploaded$.pipe(
      switchMap(() => {
        const uploads = files.map((f) => cache.get(f)!);
        return this.api.post<ApiResponse<AdminProduct>>('/products', uploads.length ? { ...payload, uploads } : payload);
      }),
      map((r) => r.data),
    );
  }
  update(id: string, payload: ProductPayload): Observable<AdminProduct> {
    return this.api.patch<ApiResponse<AdminProduct>>(`/products/${this.id(id)}`, payload).pipe(map((r) => r.data));
  }
  /** حذف ناعم: المنتج بيختفي من الأدمن والمتجر لكن الطلبات القديمة بتفضل شايفاه */
  remove(id: string): Observable<unknown> {
    return this.api.delete(`/products/${this.id(id)}`);
  }
  /** PATCH /products/:id/low-stock-threshold — 0..1000 */
  setLowStockThreshold(id: string, threshold: number): Observable<{ lowStockThreshold: number }> {
    return this.api.patch<ApiResponse<{ lowStockThreshold: number }>>(`/products/${this.id(id)}/low-stock-threshold`, { threshold }).pipe(map((r) => r.data));
  }
  /** إما stock (تحديد الرقم) أو change (زيادة/نقص)، مش الاتنين */
  setStock(id: string, change: { stock: number } | { change: number }): Observable<{ stock: number }> {
    return this.api.patch<ApiResponse<{ stock: number }>>(`/products/${this.id(id)}/stock`, change).pipe(map((r) => r.data));
  }

  // ---- الصور: الباك بيرجّع قايمة الصور كلها بعد كل عملية ----
  addImages(id: string, files: File[]): Observable<ProductImage[]> {
    return this.uploader.upload('products', files).pipe(
      switchMap((uploads) => this.api.post<ApiResponse<ProductImage[]>>(`/products/${this.id(id)}/images`, { uploads })),
      map((r) => r.data),
    );
  }
  removeImage(id: string, imageId: string): Observable<ProductImage[]> {
    return this.api.delete<ApiResponse<ProductImage[]>>(`/products/${this.id(id)}/images/${this.id(imageId)}`).pipe(map((r) => r.data));
  }
  setMainImage(id: string, imageId: string): Observable<ProductImage[]> {
    return this.api.patch<ApiResponse<ProductImage[]>>(`/products/${this.id(id)}/images/${this.id(imageId)}/main`, {}).pipe(map((r) => r.data));
  }

  /** القطاعات (لاختيار قطاعات المنتج). كل القطاعات حتى غير المفعّلة. */
  sectors(): Observable<AdminSectorRef[]> {
    return this.api.get<ApiResponse<AdminSectorRef[]>>('/sectors/admin').pipe(map((r) => r.data));
  }
}
