import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { formatDate, formatDateTime } from '../../../shared/utils/date';
import { formatEgp } from '../../../shared/utils/money';
import { ADMIN_PATHS } from '../admin-paths';
import { AdminSalesService } from '../admin-sales.service';
import { listResource } from '../shared/list-state';
import { PageHeader } from '../shared/page-header';
import { SearchBox } from '../shared/search-box';
import { StateBox } from '../shared/state-box';

/** الموظفين + صافي مبيعات كل واحد. التعيين/الإلغاء من صفحة العميل. */
@Component({
  selector: 'adm-employees-list',
  imports: [RouterLink, Pagination, PageHeader, SearchBox, StateBox],
  templateUrl: './employees-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeesList {
  private readonly service = inject(AdminSalesService);
  protected readonly list = listResource(['q', 'isActive'], (q) => this.service.employees(q));
  protected readonly ready = computed(() => { const s = this.list.state(); return s.status === 'ready' ? s.page : null; });
  protected readonly filters = computed(() => this.list.query().filters);
  protected readonly paths = ADMIN_PATHS;
  protected readonly money = formatEgp;
  protected readonly day = formatDate;
  protected readonly when = formatDateTime;
  protected onActive(e: Event): void { this.list.setFilters({ isActive: (e.target as HTMLSelectElement).value }); }
}
