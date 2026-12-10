import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService, QueryParams } from '../../core/api/api.service';
import { ApiPagedResponse, ApiResponse } from '../../core/api/api-response';
import { AdminCustomer, AdminCustomerDetails, Page } from './admin.models';
import { ListQuery } from './shared/list-state';

const PAGE_SIZE = 20;

/** العملاء (/users). حسابات الأدمن بتتدار من قاعدة البيانات مش من هنا. */
@Injectable({ providedIn: 'root' })
export class AdminUsersService {
  private readonly api = inject(ApiService);
  private readonly id = encodeURIComponent;

  list(q: ListQuery): Observable<Page<AdminCustomer>> {
    const params: QueryParams = { page: q.page, limit: PAGE_SIZE, ...q.filters };
    return this.api.get<ApiPagedResponse<AdminCustomer>>('/users', params).pipe(map((r) => ({ items: r.data, meta: r.meta })));
  }
  byId(id: string): Observable<AdminCustomerDetails> { return this.api.get<ApiResponse<AdminCustomerDetails>>(`/users/${this.id(id)}`).pipe(map((r) => r.data)); }
  setStatus(id: string, isActive: boolean): Observable<AdminCustomer> {
    return this.api.patch<ApiResponse<AdminCustomer>>(`/users/${this.id(id)}/status`, { isActive }).pipe(map((r) => r.data));
  }
  makeEmployee(id: string): Observable<AdminCustomer> {
    return this.api.post<ApiResponse<AdminCustomer>>(`/users/${this.id(id)}/make-employee`, {}).pipe(map((r) => r.data));
  }
  removeEmployee(id: string): Observable<AdminCustomer> {
    return this.api.post<ApiResponse<AdminCustomer>>(`/users/${this.id(id)}/remove-employee`, {}).pipe(map((r) => r.data));
  }
  resetPassword(id: string, newPassword: string): Observable<AdminCustomer> {
    return this.api.post<ApiResponse<AdminCustomer>>(`/users/${this.id(id)}/reset-password`, { newPassword }).pipe(map((r) => r.data));
  }
}
