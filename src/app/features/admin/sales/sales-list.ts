import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { tap } from 'rxjs';
import { SALE_STATUS_OPTIONS } from '../../../shared/constants/sale-status';
import { SalesTotals } from '../../../shared/models/sale';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { formatEgp } from '../../../shared/utils/money';
import { AdminSalesService } from '../admin-sales.service';
import { listResource } from '../shared/list-state';
import { PageHeader } from '../shared/page-header';
import { SearchBox } from '../shared/search-box';
import { PurgeButton } from '../shared/purge-button';
import { StateBox } from '../shared/state-box';
import { SalesTable } from './sales-table';

/** مبيعات الفرع لكل الموظفين: بحث + حالة + تاريخ (+ employee من الرابط)، وملخص للنتائج كلها. */
@Component({
  selector: 'adm-sales-list',
  imports: [Pagination, PageHeader, SearchBox, StateBox, SalesTable, PurgeButton],
  templateUrl: './sales-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminSalesList {
  private readonly service = inject(AdminSalesService);
  protected readonly summary = signal<SalesTotals | null>(null);
  protected readonly list = listResource(['q', 'status', 'from', 'to', 'employee'], (q) => this.service.list(q).pipe(tap((p) => this.summary.set(p.summary))));
  protected readonly ready = computed(() => { const s = this.list.state(); return s.status === 'ready' ? s.page : null; });
  protected readonly filters = computed(() => this.list.query().filters);
  protected readonly money = formatEgp;
  protected readonly statuses = SALE_STATUS_OPTIONS;
  protected set(key: string, e: Event): void { this.list.setFilters({ [key]: (e.target as HTMLInputElement | HTMLSelectElement).value }); }
}
