import { Injectable, inject } from '@angular/core';
import { Observable, map, switchMap } from 'rxjs';
import { DirectUploadService } from '../../core/api/direct-upload.service';
import { ApiService, QueryParams } from '../../core/api/api.service';
import { ApiPagedResponse, ApiResponse } from '../../core/api/api-response';
import { AdminSettings, AuditEntry, Page } from './admin.models';
import { fromDateInput } from './shared/date-input';
import { ListQuery } from './shared/list-state';

const PAGE_SIZE = 25;

/** إعدادات الموقع (/settings) وسجل عمليات الأدمن (/admin/audit-logs). */
@Injectable({ providedIn: 'root' })
export class AdminSettingsService {
  private readonly api = inject(ApiService);
  private readonly uploader = inject(DirectUploadService);

  get(): Observable<AdminSettings> { return this.api.get<ApiResponse<AdminSettings>>('/settings').pipe(map((r) => r.data)); }
  /** social بتتبدّل كلها، فلازم تتبعت كاملة */
  update(payload: Record<string, unknown>): Observable<AdminSettings> { return this.api.patch<ApiResponse<AdminSettings>>('/settings', payload).pipe(map((r) => r.data)); }
  setLogo(file: File): Observable<AdminSettings> {
    return this.uploader.upload('settings', [file]).pipe(
      switchMap((uploads) => this.api.post<ApiResponse<AdminSettings>>('/settings/logo', { uploads })),
      map((r) => r.data),
    );
  }
  removeLogo(): Observable<AdminSettings> { return this.api.delete<ApiResponse<AdminSettings>>('/settings/logo').pipe(map((r) => r.data)); }

  auditLogs(q: ListQuery): Observable<Page<AuditEntry>> {
    const { from, to, ...rest } = q.filters;
    // الفلتر بتاريخ (يوم)؛ الباك عايز لحظة: من أول اليوم لآخره
    const params: QueryParams = {
      page: q.page, limit: PAGE_SIZE, ...rest,
      ...(from && { from: fromDateInput(from) ?? '' }),
      ...(to && { to: fromDateInput(to, true) ?? '' }),
    };
    return this.api.get<ApiPagedResponse<AuditEntry>>('/admin/audit-logs', params).pipe(map((r) => ({ items: r.data, meta: r.meta })));
  }
}
