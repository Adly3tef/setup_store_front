import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService, QueryParams } from '../../core/api/api.service';
import { ApiPagedResponse, ApiResponse } from '../../core/api/api-response';
import { AdminCoupon, Page } from './admin.models';
import { ListQuery } from './shared/list-state';

export type CouponPayload = Record<string, unknown>;
const PAGE_SIZE = 15;

@Injectable({ providedIn: 'root' })
export class AdminCouponsService {
  private readonly api = inject(ApiService);
  private readonly id = encodeURIComponent;

  list(q: ListQuery): Observable<Page<AdminCoupon>> {
    const params: QueryParams = { page: q.page, limit: PAGE_SIZE, ...q.filters };
    return this.api.get<ApiPagedResponse<AdminCoupon>>('/coupons', params).pipe(map((r) => ({ items: r.data, meta: r.meta })));
  }
  byId(id: string): Observable<AdminCoupon> { return this.api.get<ApiResponse<AdminCoupon>>(`/coupons/${this.id(id)}`).pipe(map((r) => r.data)); }
  create(payload: CouponPayload): Observable<AdminCoupon> { return this.api.post<ApiResponse<AdminCoupon>>('/coupons', payload).pipe(map((r) => r.data)); }
  update(id: string, payload: CouponPayload): Observable<AdminCoupon> { return this.api.patch<ApiResponse<AdminCoupon>>(`/coupons/${this.id(id)}`, payload).pipe(map((r) => r.data)); }
  /** مسموح بس لو الكوبون عمره ما اتستخدم */
  remove(id: string): Observable<unknown> { return this.api.delete(`/coupons/${this.id(id)}`); }
}
