import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AdminReview } from '../../../shared/models/review';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { formatDateTime } from '../../../shared/utils/date';
import { stars } from '../../../shared/utils/stars';
import { AdminGrowthService } from '../admin-growth.service';
import { ActionRunner } from '../shared/action-runner';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { listResource } from '../shared/list-state';
import { PageHeader } from '../shared/page-header';
import { PurgeButton } from '../shared/purge-button';
import { SearchBox } from '../shared/search-box';
import { StateBox } from '../shared/state-box';

/** مراجعة تقييمات المتجر: إخفاء (بسبب اختياري) واسترجاع. التقييم المخفي بيختفي من الموقع فورًا. */
@Component({
  selector: 'adm-reviews-list',
  imports: [Pagination, PageHeader, SearchBox, StateBox, ConfirmDialog, PurgeButton],
  templateUrl: './reviews-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReviewsList {
  private readonly service = inject(AdminGrowthService);
  protected readonly act = new ActionRunner();
  protected readonly list = listResource(['q', 'status', 'rating'], (q) => this.service.reviews(q));
  protected readonly ready = computed(() => { const s = this.list.state(); return s.status === 'ready' ? s.page : null; });
  protected readonly filters = computed(() => this.list.query().filters);
  protected readonly when = formatDateTime;
  protected readonly stars = stars;
  protected readonly target = signal<AdminReview | null>(null);

  protected set(key: string, e: Event): void { this.list.setFilters({ [key]: (e.target as HTMLSelectElement).value }); }
  protected askDelete(r: AdminReview): void { this.act.clearError(); this.target.set(r); }
  protected del(reason: string): void {
    const r = this.target()!;
    this.act.run('del', this.service.deleteReview(r._id, reason.trim() || undefined), { ok: 'اتخفى التقييم', toastError: false, done: () => { this.target.set(null); this.list.reload(); } });
  }
  protected restore(r: AdminReview): void { this.act.run('res-' + r._id, this.service.restoreReview(r._id), { ok: 'اتسترجع التقييم', done: () => this.list.reload() }); }
}
