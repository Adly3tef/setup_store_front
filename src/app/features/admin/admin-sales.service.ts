import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService, QueryParams } from '../../core/api/api.service';
import { ApiPagedResponse, ApiResponse, PageMeta } from '../../core/api/api-response';
import { Sale, SaleListItem, SalesTotals } from '../../shared/models/sale';
import { AdminEmployee, AdminNotification, LowStockProduct, Page, SalesReport, TopChannel, TopProduct } from './admin.models';
import { ListQuery } from './shared/list-state';

const PAGE_SIZE = 20;

export interface SalesPageData extends Page<SaleListItem> { summary: SalesTotals; allTime?: SalesTotals; employee?: { _id: string; name: string; email?: string; phone?: string; isActive?: boolean } }

type SalesRes = ApiPagedResponse<SaleListItem> & { meta: PageMeta & { summary: SalesTotals; allTime?: SalesTotals }; employee?: SalesPageData['employee'] };

/** مبيعات الفرع والموظفين والتقارير والإشعارات (/admin/...). */
@Injectable({ providedIn: 'root' })
export class AdminSalesService {
  private readonly api = inject(ApiService);
  private readonly id = encodeURIComponent;

  private sales(path: string, q: ListQuery): Observable<SalesPageData> {
    const params: QueryParams = { page: q.page, limit: PAGE_SIZE, ...q.filters };
    return this.api.get<SalesRes>(path, params).pipe(map((r) => ({ items: r.data, meta: r.meta, summary: r.meta.summary, allTime: r.meta.allTime, employee: r.employee })));
  }
  list(q: ListQuery): Observable<SalesPageData> { return this.sales('/admin/sales', q); }
  employeeSales(id: string, q: ListQuery): Observable<SalesPageData> { return this.sales(`/admin/employees/${this.id(id)}/sales`, q); }

  byId(id: string): Observable<Sale> { return this.api.get<ApiResponse<Sale>>(`/admin/sales/${this.id(id)}`).pipe(map((r) => r.data)); }
  resendInvoice(id: string): Observable<void> {
    return this.api.post<ApiResponse<unknown>>(`/admin/sales/${encodeURIComponent(id)}/invoice/resend`, {}).pipe(map(() => undefined));
  }

  createReturn(id: string, body: { items: { productId: string; quantity: number }[]; reason: string }, key: string): Observable<Sale> {
    return this.api.post<ApiResponse<Sale>>(`/admin/sales/${this.id(id)}/returns`, body, { 'Idempotency-Key': key }).pipe(map((r) => r.data));
  }

  employees(q: ListQuery): Observable<Page<AdminEmployee>> {
    const params: QueryParams = { page: q.page, limit: PAGE_SIZE, ...q.filters };
    return this.api.get<ApiPagedResponse<AdminEmployee>>('/admin/employees', params).pipe(map((r) => ({ items: r.data, meta: r.meta })));
  }

  report(days: number, employee?: string): Observable<SalesReport> {
    const params: QueryParams = { days, ...(employee && { employee }) };
    return this.api.get<ApiResponse<SalesReport>>('/admin/reports/sales', params).pipe(map((r) => r.data));
  }
  topProducts(channel: TopChannel, limit = 10): Observable<TopProduct[]> {
    return this.api.get<ApiResponse<TopProduct[]>>('/admin/reports/top-products', { channel, limit }).pipe(map((r) => r.data));
  }

  // ---- الإشعارات ----
  notifications(q: ListQuery): Observable<Page<AdminNotification> & { unread: number }> {
    const params: QueryParams = { page: q.page, limit: PAGE_SIZE, ...q.filters };
    return this.api.get<ApiPagedResponse<AdminNotification> & { meta: PageMeta & { unread: number } }>('/admin/notifications', params).pipe(map((r) => ({ items: r.data, meta: r.meta, unread: r.meta.unread })));
  }
  unreadCount(): Observable<number> { return this.api.get<ApiResponse<{ unread: number }>>('/admin/notifications/unread-count').pipe(map((r) => r.data.unread)); }
  markRead(id: string): Observable<unknown> { return this.api.patch(`/admin/notifications/${this.id(id)}/read`, {}); }
  readAll(): Observable<unknown> { return this.api.post('/admin/notifications/read-all', {}); }
  deleteRead(): Observable<unknown> { return this.api.delete('/admin/notifications/read'); }
  lowStock(q: ListQuery): Observable<Page<LowStockProduct>> {
    const params: QueryParams = { page: q.page, limit: PAGE_SIZE, ...q.filters };
    return this.api.get<ApiPagedResponse<LowStockProduct>>('/admin/low-stock', params).pipe(map((r) => ({ items: r.data, meta: r.meta })));
  }
}
