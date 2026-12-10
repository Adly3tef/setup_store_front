import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService, QueryParams } from '../../core/api/api.service';
import { ApiPagedResponse, ApiResponse, PageMeta } from '../../core/api/api-response';
import { Page } from '../admin/admin.models';
import { ListQuery } from '../admin/shared/list-state';
import { PosDashboard, PosProduct, Sale, SaleListItem, SalePayload, SalesPage, SalesTotals } from './pos.models';

const PAGE_SIZE = 20;

/** نداءات الموظف (/employee/...). البيع والمرتجع بيحتاجوا Idempotency-Key عشان الضغط المكرر مايسجّلش مرتين. */
@Injectable({ providedIn: 'root' })
export class PosService {
  private readonly api = inject(ApiService);
  private readonly id = encodeURIComponent;

  dashboard(days: number): Observable<PosDashboard> {
    return this.api.get<ApiResponse<PosDashboard>>('/employee/dashboard', { days }).pipe(map((r) => r.data));
  }

  products(q: string, page = 1, limit = 12): Observable<Page<PosProduct>> {
    const params: QueryParams = { page, limit, ...(q && { q }) };
    return this.api.get<ApiPagedResponse<PosProduct>>('/employee/products', params).pipe(map((r) => ({ items: r.data, meta: r.meta })));
  }

  createSale(body: SalePayload, key: string): Observable<{ sale: Sale; replayed: boolean }> {
    return this.api.post<ApiResponse<Sale> & { replayed?: boolean }>('/employee/sales', body, { 'Idempotency-Key': key }).pipe(map((r) => ({ sale: r.data, replayed: !!r.replayed })));
  }

  sales(q: ListQuery): Observable<SalesPage> {
    const params: QueryParams = { page: q.page, limit: PAGE_SIZE, ...q.filters };
    return this.api.get<ApiPagedResponse<SaleListItem> & { meta: PageMeta & { summary: SalesTotals } }>('/employee/sales', params).pipe(
      map((r) => ({ items: r.data, meta: r.meta, summary: r.meta.summary })),
    );
  }

  byId(id: string): Observable<Sale> {
    return this.api.get<ApiResponse<Sale>>(`/employee/sales/${this.id(id)}`).pipe(map((r) => r.data));
  }

  createReturn(id: string, body: { items: { productId: string; quantity: number }[]; reason: string }, key: string): Observable<Sale> {
    return this.api.post<ApiResponse<Sale>>(`/employee/sales/${this.id(id)}/returns`, body, { 'Idempotency-Key': key }).pipe(map((r) => r.data));
  }

  resendInvoice(id: string): Observable<void> {
    return this.api.post<ApiResponse<unknown>>(`/employee/sales/${this.id(id)}/invoice/resend`, {}).pipe(map(() => undefined));
  }
}

/** مفتاح Idempotency صالح للباك: 8-100 حرف من A-Z a-z 0-9 _ - */
export function newIdempotencyKey(): string {
  return crypto.randomUUID();
}
