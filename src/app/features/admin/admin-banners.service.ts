import { Injectable, inject } from '@angular/core';
import { Observable, map, switchMap } from 'rxjs';
import { DirectUploadService } from '../../core/api/direct-upload.service';
import { ApiService } from '../../core/api/api.service';
import { ApiResponse } from '../../core/api/api-response';
import { AdminBanner } from './admin.models';

export type BannerPayload = Record<string, unknown>;

/** بانرات الصفحة الرئيسية (/banners). */
@Injectable({ providedIn: 'root' })
export class AdminBannersService {
  private readonly api = inject(ApiService);
  private readonly uploader = inject(DirectUploadService);
  private readonly id = encodeURIComponent;

  list(): Observable<AdminBanner[]> { return this.api.get<ApiResponse<AdminBanner[]>>('/banners').pipe(map((r) => r.data)); }
  create(payload: BannerPayload): Observable<AdminBanner> { return this.api.post<ApiResponse<AdminBanner>>('/banners', payload).pipe(map((r) => r.data)); }
  update(id: string, payload: BannerPayload): Observable<AdminBanner> { return this.api.patch<ApiResponse<AdminBanner>>(`/banners/${this.id(id)}`, payload).pipe(map((r) => r.data)); }
  remove(id: string): Observable<unknown> { return this.api.delete(`/banners/${this.id(id)}`); }
  reorder(items: { id: string; sortOrder: number }[]): Observable<unknown> { return this.api.patch('/banners/reorder', { items }); }
  setImage(id: string, file: File): Observable<AdminBanner> {
    return this.uploader.upload('banners', [file]).pipe(
      switchMap((uploads) => this.api.post<ApiResponse<AdminBanner>>(`/banners/${this.id(id)}/image`, { uploads })),
      map((r) => r.data),
    );
  }
}
