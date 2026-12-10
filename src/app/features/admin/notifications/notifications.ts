import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { formatDateTime } from '../../../shared/utils/date';
import { localized } from '../../../shared/utils/localized';
import { ADMIN_PATHS } from '../admin-paths';
import { AdminSalesService } from '../admin-sales.service';
import { AdminNotification } from '../admin.models';
import { AdminAlerts } from '../admin-alerts';
import { ActionRunner } from '../shared/action-runner';
import { listResource } from '../shared/list-state';
import { PageHeader } from '../shared/page-header';
import { StateBox } from '../shared/state-box';

/** تنبيهات المخزون (قرب يخلص / نفد). القراءة لكل أدمن لوحده، و"حذف المقروء" بيمسح المقفول بس. */
@Component({
  selector: 'adm-notifications',
  imports: [RouterLink, Pagination, PageHeader, StateBox],
  templateUrl: './notifications.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Notifications {
  private readonly service = inject(AdminSalesService);
  private readonly alerts = inject(AdminAlerts);
  protected readonly act = new ActionRunner();
  protected readonly list = listResource(['unread', 'type'], (q) => this.service.notifications(q));
  protected readonly ready = computed(() => { const s = this.list.state(); return s.status === 'ready' ? s.page : null; });
  protected readonly filters = computed(() => this.list.query().filters);
  protected readonly paths = ADMIN_PATHS;
  protected readonly when = formatDateTime;
  protected readonly label = localized;

  protected set(key: string, e: Event): void { this.list.setFilters({ [key]: (e.target as HTMLSelectElement).value }); }

  protected read(n: AdminNotification): void {
    if (n.read) return;
    this.act.run('read-' + n._id, this.service.markRead(n._id), { done: () => { this.alerts.refresh(); this.list.reload(); } });
  }
  protected readAll(): void { this.act.run('all', this.service.readAll(), { ok: 'اتعلّمت كلها مقروءة', done: () => { this.alerts.refresh(); this.list.reload(); } }); }
  protected deleteRead(): void { this.act.run('del', this.service.deleteRead(), { ok: 'اتمسحت المقروءة المقفولة', done: () => this.list.reload() }); }
}
