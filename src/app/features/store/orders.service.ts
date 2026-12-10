import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService, QueryParams } from '../../core/api/api.service';
import { ApiPagedResponse, ApiResponse } from '../../core/api/api-response';
import { CheckoutPayload, Order, OrderStatus } from '../../shared/models/order';

/** نداءات طلبات العميل (كلها محتاجة تسجيل دخول). */
@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly api = inject(ApiService);

  /** بينشئ الطلب من السلة الحالية (الباك بيفضّي السلة). */
  create(payload: CheckoutPayload): Observable<Order> {
    return this.api.post<ApiResponse<Order>>('/orders', payload).pipe(map((res) => res.data));
  }

  /** طلب واحد من طلبات العميل (404 لو مش بتاعه). */
  byId(id: string): Observable<Order> {
    return this.api.get<ApiResponse<Order>>(`/orders/${encodeURIComponent(id)}`).pipe(map((res) => res.data));
  }

  /** طلباتي (الأحدث الأول) مع ترقيم الصفحات وفلتر الحالة */
  list(options: { page?: number; limit?: number; status?: OrderStatus } = {}): Observable<ApiPagedResponse<Order>> {
    const params: QueryParams = {};
    for (const [key, value] of Object.entries(options)) if (value !== undefined) params[key] = value;
    return this.api.get<ApiPagedResponse<Order>>('/orders', params);
  }

  /** إلغاء طلب (مسموح والطلب قيد المراجعة وغير مدفوع بس). reason اختياري (حتى 300 حرف). */
  cancel(id: string, reason?: string): Observable<Order> {
    return this.api.post<ApiResponse<Order>>(`/orders/${encodeURIComponent(id)}/cancel`, reason ? { reason } : {}).pipe(map((res) => res.data));
  }
}
