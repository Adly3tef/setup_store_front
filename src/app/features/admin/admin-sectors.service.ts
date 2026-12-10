import { Injectable, inject } from '@angular/core';
import { Observable, map, switchMap } from 'rxjs';
import { DirectUploadService } from '../../core/api/direct-upload.service';
import { ApiService } from '../../core/api/api.service';
import { ApiResponse } from '../../core/api/api-response';
import { AdminSector } from './admin.models';

export type SectorPayload = Record<string, unknown>;

/** قطاعات المنشآت وفورم طلب التجهيز الخاص بكل قطاع (/sectors). */
@Injectable({ providedIn: 'root' })
export class AdminSectorsService {
  private readonly api = inject(ApiService);
  private readonly uploader = inject(DirectUploadService);
  private readonly id = encodeURIComponent;

  /** كل القطاعات من غير الفورم (أخف) */
  list(): Observable<AdminSector[]> {
    return this.api.get<ApiResponse<AdminSector[]>>('/sectors/admin').pipe(map((r) => r.data));
  }
  byId(id: string): Observable<AdminSector> {
    return this.api.get<ApiResponse<AdminSector>>(`/sectors/admin/${this.id(id)}`).pipe(map((r) => r.data));
  }
  create(payload: SectorPayload): Observable<AdminSector> {
    return this.api.post<ApiResponse<AdminSector>>('/sectors', payload).pipe(map((r) => r.data));
  }
  /** formFields لو اتبعتت بتستبدل القايمة كلها */
  update(id: string, payload: SectorPayload): Observable<AdminSector> {
    return this.api.patch<ApiResponse<AdminSector>>(`/sectors/${this.id(id)}`, payload).pipe(map((r) => r.data));
  }
  remove(id: string): Observable<unknown> { return this.api.delete(`/sectors/${this.id(id)}`); }
  reorder(items: { id: string; sortOrder: number }[]): Observable<unknown> { return this.api.patch('/sectors/reorder', { items }); }
  setImage(id: string, file: File): Observable<AdminSector> {
    return this.uploader.upload('sectors', [file]).pipe(
      switchMap((uploads) => this.api.post<ApiResponse<AdminSector>>(`/sectors/${this.id(id)}/image`, { uploads })),
      map((r) => r.data),
    );
  }
  removeImage(id: string): Observable<AdminSector> {
    return this.api.delete<ApiResponse<AdminSector>>(`/sectors/${this.id(id)}/image`).pipe(map((r) => r.data));
  }
}
