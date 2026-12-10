import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { formatDateTime } from '../../../shared/utils/date';
import { localized } from '../../../shared/utils/localized';
import { formatEgp } from '../../../shared/utils/money';
import { listResource } from '../../admin/shared/list-state';
import { PageHeader } from '../../admin/shared/page-header';
import { PurgeButton } from '../../admin/shared/purge-button';
import { SearchBox } from '../../admin/shared/search-box';
import { StateBox } from '../../admin/shared/state-box';
import { SALE_STATUS, SALE_STATUS_OPTIONS } from '../../../shared/constants/sale-status';
import { POS_PATHS } from '../pos-paths';
import { SalesTotals } from '../pos.models';
import { PosService } from '../pos.service';
import { tap } from 'rxjs';

/** مبيعاتي: بحث (رقم البيع/اسم/موبايل العميل) + فلتر الحالة والتاريخ، وملخص للنتائج كلها. */
@Component({
  selector: 'pos-sales-list',
  imports: [RouterLink, Pagination, PageHeader, SearchBox, StateBox, PurgeButton],
  templateUrl: './sales-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SalesList {
  private readonly service = inject(PosService);
  protected readonly summary = signal<SalesTotals | null>(null);
  protected readonly list = listResource(['q', 'status', 'from', 'to'], (q) => this.service.sales(q).pipe(tap((p) => this.summary.set(p.summary))));
  protected readonly ready = computed(() => {
    const s = this.list.state();
    return s.status === 'ready' ? s.page : null;
  });
  protected readonly filters = computed(() => this.list.query().filters);
  protected readonly paths = POS_PATHS;
  protected readonly money = formatEgp;
  protected readonly when = formatDateTime;
  protected readonly label = localized;
  protected readonly status = SALE_STATUS;
  protected readonly statuses = SALE_STATUS_OPTIONS;

  protected set(key: string, e: Event): void { this.list.setFilters({ [key]: (e.target as HTMLInputElement | HTMLSelectElement).value }); }
  protected items(names: { name: Parameters<typeof localized>[0]; quantity: number }[]): string {
    const first = names.slice(0, 2).map((i) => `${localized(i.name)} ×${i.quantity}`).join('، ');
    return names.length > 2 ? `${first} +${names.length - 2}` : first;
  }
}
