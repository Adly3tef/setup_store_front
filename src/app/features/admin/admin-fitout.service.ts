import { DirectUploadService } from '../../core/api/direct-upload.service';
import { Injectable, inject } from '@angular/core';
import { Observable, map, switchMap } from 'rxjs';
import { ApiService, QueryParams } from '../../core/api/api.service';
import { ApiPagedResponse, ApiResponse } from '../../core/api/api-response';
import {
  AdminFitoutListItem, AdminFitoutRequest, AdminQuotation, ContactLogEntry, ContactOutcome,
  FitoutPayment, Page, QuotationPayload,
} from './admin.models';
import { ListQuery } from './shared/list-state';

const PAGE_SIZE = 15;
const BASE = '/fitout-requests/admin';

/** نداءات طلبات التجهيز وعروض الأسعار للأدمن. */
@Injectable({ providedIn: 'root' })
export class AdminFitoutService {
  private readonly api = inject(ApiService);
  private readonly uploader = inject(DirectUploadService);
  private readonly id = encodeURIComponent;

  list(q: ListQuery): Observable<Page<AdminFitoutListItem>> {
    const params: QueryParams = { page: q.page, limit: PAGE_SIZE, ...q.filters };
    return this.api.get<ApiPagedResponse<AdminFitoutListItem>>(BASE, params).pipe(map((r) => ({ items: r.data, meta: r.meta })));
  }

  byId(id: string): Observable<AdminFitoutRequest> {
    return this.api.get<ApiResponse<AdminFitoutRequest>>(`${BASE}/${this.id(id)}`).pipe(map((r) => r.data));
  }

  quotations(id: string): Observable<AdminQuotation[]> {
    return this.api.get<ApiResponse<AdminQuotation[]>>(`${BASE}/${this.id(id)}/quotations`).pipe(map((r) => r.data));
  }

  startReview(id: string): Observable<AdminFitoutRequest> {
    return this.post<AdminFitoutRequest>(`${BASE}/${this.id(id)}/start-review`, {});
  }
  addContactNote(id: string, note: string, outcome?: ContactOutcome): Observable<ContactLogEntry> {
    return this.post<ContactLogEntry>(`${BASE}/${this.id(id)}/contact-notes`, { note, ...(outcome && { outcome }) });
  }
  reject(id: string, reason: string): Observable<AdminFitoutRequest> {
    return this.post<AdminFitoutRequest>(`${BASE}/${this.id(id)}/reject`, { reason });
  }
  cancel(id: string, reason?: string): Observable<AdminFitoutRequest> {
    return this.post<AdminFitoutRequest>(`${BASE}/${this.id(id)}/cancel`, { ...(reason && { reason }) });
  }
  confirm(id: string): Observable<AdminFitoutRequest> {
    return this.post<AdminFitoutRequest>(`${BASE}/${this.id(id)}/confirm`, {});
  }
  advanceProduction(id: string, status: 'in_production' | 'ready' | 'completed', note?: string): Observable<AdminFitoutRequest> {
    return this.post<AdminFitoutRequest>(`${BASE}/${this.id(id)}/production`, { status, ...(note && { note }) });
  }
  addPayment(id: string, payload: { amount: number; note?: string; receivedAt?: string }): Observable<{ agreedPrice: number; payments: FitoutPayment[] }> {
    return this.post(`${BASE}/${this.id(id)}/payments`, payload);
  }

  // ---- عروض الأسعار (/quotations) ----
  createQuotation(requestId: string, payload: QuotationPayload): Observable<AdminQuotation> {
    return this.post<AdminQuotation>(`${BASE}/${this.id(requestId)}/quotations`, payload);
  }
  updateQuotation(id: string, payload: Partial<QuotationPayload>): Observable<AdminQuotation> {
    return this.api.patch<ApiResponse<AdminQuotation>>(`/quotations/${this.id(id)}`, payload).pipe(map((r) => r.data));
  }
  deleteQuotation(id: string): Observable<unknown> {
    return this.api.delete(`/quotations/${this.id(id)}`);
  }
  addQuotationImages(id: string, files: File[]): Observable<AdminQuotation> {
    return this.uploader.upload('quotation', files).pipe(
      switchMap((uploads) => this.api.post<ApiResponse<AdminQuotation>>(`/quotations/${this.id(id)}/images`, { uploads })),
      map((r) => r.data),
    );
  }
  removeQuotationImage(id: string, imageId: string): Observable<AdminQuotation> {
    return this.api.delete<ApiResponse<AdminQuotation>>(`/quotations/${this.id(id)}/images/${this.id(imageId)}`).pipe(map((r) => r.data));
  }
  sendQuotation(id: string): Observable<AdminQuotation> { return this.post<AdminQuotation>(`/quotations/${this.id(id)}/send`, {}); }
  acceptQuotation(id: string): Observable<AdminQuotation> { return this.post<AdminQuotation>(`/quotations/${this.id(id)}/accept`, {}); }
  rejectQuotation(id: string, reason: string): Observable<AdminQuotation> {
    return this.post<AdminQuotation>(`/quotations/${this.id(id)}/reject`, { reason });
  }
  withdrawQuotation(id: string, reason?: string): Observable<AdminQuotation> {
    return this.post<AdminQuotation>(`/quotations/${this.id(id)}/withdraw`, { ...(reason && { reason }) });
  }

  private post<T>(path: string, body: unknown): Observable<T> {
    return this.api.post<ApiResponse<T>>(path, body).pipe(map((r) => r.data));
  }
}
