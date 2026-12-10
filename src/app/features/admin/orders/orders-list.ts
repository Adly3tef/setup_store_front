import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ORDER_STATUS_LABELS, ORDER_STEPS, PAYMENT_STATUS_LABELS } from '../../../shared/constants/order-status';
import { OrderStatus } from '../../../shared/models/order';
import { formatDateTime } from '../../../shared/utils/date';
import { formatEgp } from '../../../shared/utils/money';
import { OrderStatusBadge } from '../../../shared/ui/order-status-badge';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { ADMIN_PATHS } from '../admin-paths';
import { AdminOrdersService } from '../admin-orders.service';
import { listResource } from '../shared/list-state';
import { PageHeader } from '../shared/page-header';
import { SearchBox } from '../shared/search-box';
import { PurgeButton } from '../shared/purge-button';
import { StateBox } from '../shared/state-box';

const STATUSES: readonly OrderStatus[] = [...ORDER_STEPS, 'cancelled'];

/** قايمة الطلبات: فلتر بالحالة والدفع وبحث (رقم الطلب / الاسم / التليفون). كله في الرابط. */
@Component({
  selector: 'adm-orders-list',
  imports: [RouterLink, OrderStatusBadge, Pagination, PageHeader, SearchBox, StateBox, PurgeButton],
  templateUrl: './orders-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersList {
  private readonly service = inject(AdminOrdersService);

  protected readonly list = listResource(['status', 'paymentStatus', 'q'], (q) => this.service.list(q));
  protected readonly ready = computed(() => {
    const s = this.list.state();
    return s.status === 'ready' ? s.page : null;
  });

  protected readonly statuses = STATUSES.map((value) => ({ value, label: ORDER_STATUS_LABELS[value] }));
  protected readonly paymentLabels = PAYMENT_STATUS_LABELS;
  protected readonly money = formatEgp;
  protected readonly date = formatDateTime;
  protected readonly path = ADMIN_PATHS.order;
  protected readonly filters = computed(() => this.list.query().filters);

  protected onSelect(key: string, e: Event): void {
    this.list.setFilters({ [key]: (e.target as HTMLSelectElement).value });
  }
}
