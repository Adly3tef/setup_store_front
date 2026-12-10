import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { tap } from 'rxjs';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { formatDateTime } from '../../../shared/utils/date';
import { formatEgp } from '../../../shared/utils/money';
import { ADMIN_PATHS } from '../admin-paths';
import { AdminGrowthService } from '../admin-growth.service';
import { listResource } from '../shared/list-state';
import { PageHeader } from '../shared/page-header';
import { PurgeButton } from '../shared/purge-button';
import { StateBox } from '../shared/state-box';

/** خصومات العودة اللي اتدّت (الطلب الملغي مش بيتحسب). */
@Component({
  selector: 'adm-comeback-uses',
  imports: [RouterLink, Pagination, PageHeader, StateBox, PurgeButton],
  templateUrl: './comeback-uses.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComebackUses {
  private readonly service = inject(AdminGrowthService);
  protected readonly summary = signal<{ uses: number; discountGiven: number } | null>(null);
  protected readonly list = listResource(['active', 'from', 'to'], (q) => this.service.comebackUses(q).pipe(tap((p) => this.summary.set(p.summary))));
  protected readonly ready = computed(() => { const s = this.list.state(); return s.status === 'ready' ? s.page : null; });
  protected readonly filters = computed(() => this.list.query().filters);
  protected readonly paths = ADMIN_PATHS;
  protected readonly money = formatEgp;
  protected readonly when = formatDateTime;
  protected set(key: string, e: Event): void { this.list.setFilters({ [key]: (e.target as HTMLInputElement | HTMLSelectElement).value }); }
}
