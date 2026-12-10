import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { formatDateTime } from '../../../shared/utils/date';
import { AdminGrowthService } from '../admin-growth.service';
import { ActionRunner } from '../shared/action-runner';
import { listResource } from '../shared/list-state';
import { PageHeader } from '../shared/page-header';
import { StateBox } from '../shared/state-box';

const INTENTS = { unknown: 'مش مفهوم', no_product: 'منتج مش موجود' } as const;

/** الأسئلة اللي الشات بوت معرفش يجاوبها (الأكتر تكرارًا الأول). بتتمسح تلقائي بعد 90 يوم. */
@Component({
  selector: 'adm-unanswered',
  imports: [Pagination, PageHeader, StateBox],
  templateUrl: './unanswered.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Unanswered {
  private readonly service = inject(AdminGrowthService);
  protected readonly act = new ActionRunner();
  protected readonly list = listResource(['intent', 'sort'], (q) => this.service.unanswered(q));
  protected readonly ready = computed(() => { const s = this.list.state(); return s.status === 'ready' ? s.page : null; });
  protected readonly filters = computed(() => this.list.query().filters);
  protected readonly when = formatDateTime;
  protected readonly intents = INTENTS;
  protected set(key: string, e: Event): void { this.list.setFilters({ [key]: (e.target as HTMLSelectElement).value }); }
  protected remove(id: string): void { this.act.run('rm-' + id, this.service.removeUnanswered(id), { ok: 'اتشال السؤال', done: () => this.list.reload() }); }
}
