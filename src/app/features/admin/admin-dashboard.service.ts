import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../core/api/api.service';
import { ApiResponse } from '../../core/api/api-response';
import { Dashboard } from './admin.models';

@Injectable({ providedIn: 'root' })
export class AdminDashboardService {
  private readonly api = inject(ApiService);

  /** days: 1 إلى 90 */
  get(days: number): Observable<Dashboard> {
    return this.api.get<ApiResponse<Dashboard>>('/admin/dashboard', { days }).pipe(map((r) => r.data));
  }
}
