import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map, tap } from 'rxjs';
import { SALE_STATUS_OPTIONS } from '../../../shared/constants/sale-status';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { formatEgp } from '../../../shared/utils/money';
import { ADMIN_PATHS } from '../admin-paths';
import { AdminSalesService, SalesPageData } from '../admin-sales.service';
import { listResource } from '../shared/list-state';
import { PageHeader } from '../shared/page-header';
import { SearchBox } from '../shared/search-box';
import { StateBox } from '../shared/state-box';
import { SalesTable } from '../sales/sales-table';

/** مبيعات موظف واحد (حتى لو بقى مش موظف): ملخص الفلتر + الإجمالي من البداية. */
@Component({
  selector: 'adm-employee-sales',
  imports: [Pagination, PageHeader, SearchBox, StateBox, SalesTable],
  templateUrl: './employee-sales.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeSales {
  private readonly service = inject(AdminSalesService);
  private readonly id = toSignal(inject(ActivatedRoute).paramMap.pipe(map((p) => p.get('id') ?? '')), { initialValue: inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '' });
  protected readonly extra = signal<Pick<SalesPageData, 'summary' | 'allTime' | 'employee'> | null>(null);
  protected readonly list = listResource(['q', 'status', 'from', 'to'], (q) => this.service.employeeSales(this.id(), q).pipe(tap((p) => this.extra.set({ summary: p.summary, allTime: p.allTime, employee: p.employee }))));
  protected readonly ready = computed(() => { const s = this.list.state(); return s.status === 'ready' ? s.page : null; });
  protected readonly filters = computed(() => this.list.query().filters);
  protected readonly back = ADMIN_PATHS.employees;
  protected readonly money = formatEgp;
  protected readonly statuses = SALE_STATUS_OPTIONS;
  protected set(key: string, e: Event): void { this.list.setFilters({ [key]: (e.target as HTMLInputElement | HTMLSelectElement).value }); }
}
