import { formatEgp } from '../../../shared/utils/money';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FITOUT_STATUS_LABELS } from '../../../shared/constants/fitout-status';
import { FitoutStatus } from '../../../shared/models/fitout';
import { formatDateTime } from '../../../shared/utils/date';
import { localized } from '../../../shared/utils/localized';
import { FitoutStatusBadge } from '../../../shared/ui/fitout-status-badge';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { ADMIN_PATHS } from '../admin-paths';
import { AdminFitoutService } from '../admin-fitout.service';
import { listResource } from '../shared/list-state';
import { PageHeader } from '../shared/page-header';
import { SearchBox } from '../shared/search-box';
import { StateBox } from '../shared/state-box';

/** المسودات مبتظهرش للأدمن (الباك بيستبعدها) */
const STATUSES = (Object.keys(FITOUT_STATUS_LABELS) as FitoutStatus[]).filter((s) => s !== 'draft');

/** قايمة طلبات التجهيز: فلتر بالحالة وبحث (رقم المرجع / اسم المشروع / العميل / التليفون). */
@Component({
  selector: 'adm-fitout-list',
  imports: [RouterLink, FitoutStatusBadge, Pagination, PageHeader, SearchBox, StateBox],
  templateUrl: './fitout-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FitoutList {
  private readonly service = inject(AdminFitoutService);

  protected readonly list = listResource(['status', 'q'], (q) => this.service.list(q));
  protected readonly ready = computed(() => {
    const s = this.list.state();
    return s.status === 'ready' ? s.page : null;
  });

  protected readonly statuses = STATUSES.map((value) => ({ value, label: FITOUT_STATUS_LABELS[value] }));
  protected readonly label = localized;
  protected readonly money = formatEgp;
  protected readonly date = formatDateTime;
  protected readonly path = ADMIN_PATHS.fitoutRequest;
  protected readonly filters = computed(() => this.list.query().filters);

  protected onStatus(e: Event): void {
    this.list.setFilters({ status: (e.target as HTMLSelectElement).value });
  }
}
