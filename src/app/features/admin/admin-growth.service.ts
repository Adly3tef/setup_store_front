import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService, QueryParams } from '../../core/api/api.service';
import { ApiPagedResponse, ApiResponse, PageMeta } from '../../core/api/api-response';
import { AdminReview } from '../../shared/models/review';
import { AdminReferral, ComebackSettings, ComebackUseRow, Page, ReferralSettings, ReferralStatus, ReferralSummary, UnansweredQuestion } from './admin.models';
import { ListQuery } from './shared/list-state';

const PAGE_SIZE = 20;
const paged = (q: ListQuery): QueryParams => ({ page: q.page, limit: PAGE_SIZE, ...q.filters });

/** التقييمات والشات بوت والإحالات وعروض العودة (/admin/...). */
@Injectable({ providedIn: 'root' })
export class AdminGrowthService {
  private readonly api = inject(ApiService);
  private readonly id = encodeURIComponent;

  // ---- التقييمات ----
  reviews(q: ListQuery): Observable<Page<AdminReview>> {
    return this.api.get<ApiPagedResponse<AdminReview>>('/admin/reviews', paged(q)).pipe(map((r) => ({ items: r.data, meta: r.meta })));
  }
  deleteReview(id: string, reason?: string): Observable<unknown> { return this.api.delete(`/admin/reviews/${this.id(id)}`, reason ? { reason } : {}); }
  restoreReview(id: string): Observable<unknown> { return this.api.post(`/admin/reviews/${this.id(id)}/restore`, {}); }

  // ---- الشات بوت ----
  unanswered(q: ListQuery): Observable<Page<UnansweredQuestion>> {
    return this.api.get<ApiPagedResponse<UnansweredQuestion>>('/admin/chatbot/unanswered', paged(q)).pipe(map((r) => ({ items: r.data, meta: r.meta })));
  }
  removeUnanswered(id: string): Observable<unknown> { return this.api.delete(`/admin/chatbot/unanswered/${this.id(id)}`); }

  // ---- الإعدادات ----
  referralSettings(): Observable<ReferralSettings> { return this.api.get<ApiResponse<ReferralSettings>>('/admin/referral-settings').pipe(map((r) => r.data)); }
  saveReferralSettings(body: Partial<ReferralSettings>): Observable<ReferralSettings> { return this.api.patch<ApiResponse<ReferralSettings>>('/admin/referral-settings', body).pipe(map((r) => r.data)); }
  comebackSettings(): Observable<ComebackSettings> { return this.api.get<ApiResponse<ComebackSettings>>('/admin/comeback-settings').pipe(map((r) => r.data)); }
  saveComebackSettings(body: Partial<ComebackSettings>): Observable<ComebackSettings> { return this.api.patch<ApiResponse<ComebackSettings>>('/admin/comeback-settings', body).pipe(map((r) => r.data)); }

  // ---- الإحالات والعودة ----
  summary(): Observable<ReferralSummary> { return this.api.get<ApiResponse<ReferralSummary>>('/admin/referrals/summary').pipe(map((r) => r.data)); }
  referrals(q: ListQuery): Observable<Page<AdminReferral> & { byStatus: Record<ReferralStatus, { count: number; discount: number }> }> {
    return this.api.get<ApiPagedResponse<AdminReferral> & { meta: PageMeta & { byStatus: Record<ReferralStatus, { count: number; discount: number }> } }>('/admin/referrals', paged(q))
      .pipe(map((r) => ({ items: r.data, meta: r.meta, byStatus: r.meta.byStatus })));
  }
  rejectReferral(id: string, reason: string): Observable<unknown> { return this.api.post(`/admin/referrals/${this.id(id)}/reject`, { reason }); }
  comebackUses(q: ListQuery): Observable<Page<ComebackUseRow> & { summary: { uses: number; discountGiven: number } }> {
    return this.api.get<ApiPagedResponse<ComebackUseRow> & { meta: PageMeta & { summary: { uses: number; discountGiven: number } } }>('/admin/comeback-uses', paged(q))
      .pipe(map((r) => ({ items: r.data, meta: r.meta, summary: r.meta.summary })));
  }
}
