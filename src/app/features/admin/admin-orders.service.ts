import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService, QueryParams } from '../../core/api/api.service';
import { ApiPagedResponse, ApiResponse } from '../../core/api/api-response';
import { AdminOrder, Page } from './admin.models';
import { ListQuery } from './shared/list-state';
import { OrderStatus } from '../../shared/models/order';

const PAGE_SIZE = 15;

/** نداءات الطلبات للأدمن (GET/PATCH/POST /orders/admin/...). */
@Injectable({ providedIn: 'root' })
export class AdminOrdersService {
  private readonly api = inject(ApiService);

  list(q: ListQuery): Observable<Page<AdminOrder>> {
    const params: QueryParams = { page: q.page, limit: PAGE_SIZE, ...q.filters };
    return this.api.get<ApiPagedResponse<AdminOrder>>('/orders/admin', params).pipe(map((r) => ({ items: r.data, meta: r.meta })));
  }

  byId(id: string): Observable<AdminOrder> {
    return this.api.get<ApiResponse<AdminOrder>>(`/orders/admin/${encodeURIComponent(id)}`).pipe(map((r) => r.data));
  }

  /** بينقل الطلب للحالة اللي بعدها بس (الباك بيرفض القفز) */
  setStatus(id: string, status: OrderStatus, note?: string): Observable<AdminOrder> {
    return this.api.patch<ApiResponse<AdminOrder>>(`/orders/admin/${encodeURIComponent(id)}/status`, { status, ...(note && { note }) }).pipe(map((r) => r.data));
  }

  /** POST /orders/admin/:id/invoice/resend — 409 لو الطلب مش مدفوع */
  resendInvoice(id: string): Observable<AdminOrder> {
    return this.api.post<ApiResponse<AdminOrder>>(`/orders/admin/${encodeURIComponent(id)}/invoice/resend`, {}).pipe(map((r) => r.data));
  }
  collectPayment(id: string): Observable<AdminOrder> {
    return this.api.post<ApiResponse<AdminOrder>>(`/orders/admin/${encodeURIComponent(id)}/collect-payment`, {}).pipe(map((r) => r.data));
  }

  cancel(id: string, reason?: string): Observable<AdminOrder> {
    return this.api.post<ApiResponse<AdminOrder>>(`/orders/admin/${encodeURIComponent(id)}/cancel`, { ...(reason && { reason }) }).pipe(map((r) => r.data));
  }
}
