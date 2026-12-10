import { Injectable, inject } from '@angular/core';
import { Observable, map, switchMap } from 'rxjs';
import { DirectUploadService } from '../../../core/api/direct-upload.service';
import { ApiService, QueryParams } from '../../../core/api/api.service';
import { ApiListResponse, ApiPagedResponse, ApiResponse } from '../../../core/api/api-response';
import { AttachmentKind, FitoutAttachment, FitoutListItem, FitoutRequest, FitoutStatus, Quotation } from '../../../shared/models/fitout';
import { Sector, SectorWithForm } from '../../../shared/models/sector';

/** حقول الطلب اللي العميل بيحفظها (PATCH). القيم null بتمسح الحقل، والكائنات والقوايم بتتبدّل كلها. */
export type FitoutDraftPayload = Partial<{
  location: { governorate?: string; city?: string; address?: string };
  /** بالقرش */
  expectedBudget: number | null;
  notes: string | null;
  sectorAnswers: Record<string, unknown>;
}>;

/**
 * كل نداءات "جهّز منشأتك": القطاعات، وطلبات العميل (مسودة ← إرسال ← متابعة)، وعروض الأسعار.
 * الباك: /sectors و /fitout-requests (كلها بتحتاج تسجيل دخول ما عدا القطاعات).
 */
@Injectable({ providedIn: 'root' })
export class FitoutService {
  private readonly api = inject(ApiService);
  private readonly uploader = inject(DirectUploadService);

  // ===== القطاعات (عام) =====
  sectors(): Observable<Sector[]> {
    return this.api.get<ApiListResponse<Sector>>('/sectors').pipe(map((r) => r.data));
  }

  /** قطاع واحد بحقول فورمه (404 لو مش موجود أو موقوف) */
  sector(slug: string): Observable<SectorWithForm> {
    return this.api.get<ApiResponse<SectorWithForm>>(`/sectors/${encodeURIComponent(slug)}`).pipe(map((r) => r.data));
  }

  // ===== طلباتي =====
  createDraft(sectorSlug: string): Observable<FitoutRequest> {
    return this.api.post<ApiResponse<FitoutRequest>>('/fitout-requests', { sector: sectorSlug }).pipe(map((r) => r.data));
  }

  list(opts: { page: number; limit: number; status?: FitoutStatus }): Observable<ApiPagedResponse<FitoutListItem>> {
    const params: QueryParams = { page: opts.page, limit: opts.limit };
    if (opts.status) params['status'] = opts.status;
    return this.api.get<ApiPagedResponse<FitoutListItem>>('/fitout-requests', params);
  }

  get(id: string): Observable<FitoutRequest> {
    return this.api.get<ApiResponse<FitoutRequest>>(`/fitout-requests/${id}`).pipe(map((r) => r.data));
  }

  /** حفظ المسودة (مسموح وهي مسودة بس) */
  save(id: string, payload: FitoutDraftPayload): Observable<FitoutRequest> {
    return this.api.patch<ApiResponse<FitoutRequest>>(`/fitout-requests/${id}`, payload).pipe(map((r) => r.data));
  }

  submit(id: string): Observable<FitoutRequest> {
    return this.api.post<ApiResponse<FitoutRequest>>(`/fitout-requests/${id}/submit`, {}).pipe(map((r) => r.data));
  }

  removeDraft(id: string): Observable<void> {
    return this.api.delete<unknown>(`/fitout-requests/${id}`).pipe(map(() => undefined));
  }

  cancel(id: string, reason?: string): Observable<FitoutRequest> {
    return this.api.post<ApiResponse<FitoutRequest>>(`/fitout-requests/${id}/cancel`, reason ? { reason } : {}).pipe(map((r) => r.data));
  }

  /** العميل بيوافق على عرض السعر من الموقع */
  approveQuotation(requestId: string, quotationId: string): Observable<Quotation> {
    return this.api.post<{ data: Quotation }>(`/fitout-requests/${requestId}/quotations/${quotationId}/approve`, {}).pipe(map((r) => r.data));
  }
  quotations(id: string): Observable<Quotation[]> {
    return this.api.get<ApiListResponse<Quotation>>(`/fitout-requests/${id}/quotations`).pipe(map((r) => r.data));
  }

  // ===== المرفقات (multipart) =====
  /** الباك بيرجّع قايمة المرفقات كلها بعد الرفع. حقل kind لازم ييجي قبل الملفات في الـ FormData. */
  uploadAttachments(id: string, files: File[], kind: AttachmentKind): Observable<FitoutAttachment[]> {
    return this.uploader.upload('fitout', files).pipe(
      switchMap((uploads) => this.api.post<ApiResponse<FitoutAttachment[]>>(`/fitout-requests/${id}/attachments`, { uploads, kind })),
      map((r) => r.data),
    );
  }

  removeAttachment(id: string, attachmentId: string): Observable<FitoutAttachment[]> {
    return this.api.delete<ApiResponse<FitoutAttachment[]>>(`/fitout-requests/${id}/attachments/${attachmentId}`).pipe(map((r) => r.data));
  }
}
