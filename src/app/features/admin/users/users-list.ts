import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatDate } from '../../../shared/utils/date';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { ADMIN_PATHS } from '../admin-paths';
import { AdminUsersService } from '../admin-users.service';
import { listResource } from '../shared/list-state';
import { PageHeader } from '../shared/page-header';
import { SearchBox } from '../shared/search-box';
import { StateBox } from '../shared/state-box';

/** قايمة العملاء: بحث بالاسم/الموبايل/الإيميل + فلتر الحالة. */
@Component({
  selector: 'adm-users-list',
  imports: [RouterLink, Pagination, PageHeader, SearchBox, StateBox],
  templateUrl: './users-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsersList {
  private readonly service = inject(AdminUsersService);
  protected readonly list = listResource(['q', 'isActive', 'role'], (q) => this.service.list(q));
  protected readonly ready = computed(() => {
    const s = this.list.state();
    return s.status === 'ready' ? s.page : null;
  });
  protected readonly filters = computed(() => this.list.query().filters);
  protected readonly paths = ADMIN_PATHS;
  protected readonly day = formatDate;
  protected onRole(e: Event): void { this.list.setFilters({ role: (e.target as HTMLSelectElement).value }); }
  protected onActive(e: Event): void { this.list.setFilters({ isActive: (e.target as HTMLSelectElement).value }); }
}
