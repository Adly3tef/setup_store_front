import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ImgPipe } from '../../../shared/pipes/img.pipe';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { localized } from '../../../shared/utils/localized';
import { ADMIN_PATHS } from '../admin-paths';
import { AdminSalesService } from '../admin-sales.service';
import { listResource } from '../shared/list-state';
import { PageHeader } from '../shared/page-header';
import { StateBox } from '../shared/state-box';

/** المنتجات اللي مخزونها وصل لحدها (الأقل الأول). تعديل الحد من صفحة المنتج. */
@Component({
  selector: 'adm-low-stock',
  imports: [RouterLink, Pagination, PageHeader, StateBox, ImgPipe],
  templateUrl: './low-stock.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LowStock {
  private readonly service = inject(AdminSalesService);
  protected readonly list = listResource([], (q) => this.service.lowStock(q));
  protected readonly ready = computed(() => { const s = this.list.state(); return s.status === 'ready' ? s.page : null; });
  protected readonly paths = ADMIN_PATHS;
  protected readonly label = localized;
}
