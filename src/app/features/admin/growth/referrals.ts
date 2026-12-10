import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { tap } from 'rxjs';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { formatDateTime } from '../../../shared/utils/date';
import { formatEgp } from '../../../shared/utils/money';
import { ADMIN_PATHS } from '../admin-paths';
import { AdminGrowthService } from '../admin-growth.service';
import { AdminReferral, ReferralStatus, ReferralSummary } from '../admin.models';
import { ActionRunner, apiMessage } from '../shared/action-runner';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { listResource } from '../shared/list-state';
import { PageHeader } from '../shared/page-header';
import { SearchBox } from '../shared/search-box';
import { PurgeButton } from '../shared/purge-button';
import { StateBox } from '../shared/state-box';

const STATUS: Record<ReferralStatus, { label: string; tone: 'good' | 'warn' | 'bad' }> = {
  pending: { label: 'في الانتظار', tone: 'warn' },
  qualified: { label: 'مكتملة', tone: 'good' },
  cancelled: { label: 'ملغية', tone: 'bad' },
  rejected: { label: 'مرفوضة', tone: 'bad' },
};

/** ملخص برنامج الإحالة والعودة + قايمة الدعوات (مع رفض الدعوة المشبوهة). */
@Component({
  selector: 'adm-referrals',
  imports: [RouterLink, Pagination, PageHeader, SearchBox, StateBox, ConfirmDialog, PurgeButton],
  templateUrl: './referrals.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Referrals {
  private readonly service = inject(AdminGrowthService);
  protected readonly act = new ActionRunner();
  protected readonly paths = ADMIN_PATHS;
  protected readonly money = formatEgp;
  protected readonly when = formatDateTime;
  protected readonly status = STATUS;
  protected readonly statuses = Object.keys(STATUS) as ReferralStatus[];

  protected readonly summary = signal<ReferralSummary | null>(null);
  protected readonly summaryError = signal('');
  protected readonly counts = signal<Record<ReferralStatus, { count: number; discount: number }> | null>(null);
  protected readonly list = listResource(['q', 'status', 'from', 'to'], (q) => this.service.referrals(q).pipe(tap((p) => this.counts.set(p.byStatus))));
  protected readonly ready = computed(() => { const s = this.list.state(); return s.status === 'ready' ? s.page : null; });
  protected readonly filters = computed(() => this.list.query().filters);
  protected readonly target = signal<AdminReferral | null>(null);

  constructor() { this.loadSummary(); }

  protected refresh(): void { this.list.reload(); this.loadSummary(); }

  private loadSummary(): void {
    this.service.summary().subscribe({ next: (s) => this.summary.set(s), error: (e: unknown) => this.summaryError.set(apiMessage(e, 'تعذّر تحميل الملخص.')) });
  }

  protected set(key: string, e: Event): void { this.list.setFilters({ [key]: (e.target as HTMLInputElement | HTMLSelectElement).value }); }
  protected canReject(r: AdminReferral): boolean { return r.status === 'pending' || r.status === 'qualified'; }
  protected askReject(r: AdminReferral): void { this.act.clearError(); this.target.set(r); }
  protected reject(reason: string): void {
    const r = this.target()!;
    this.act.run('reject', this.service.rejectReferral(r._id, reason.trim()), {
      ok: 'اتّرفضت الدعوة', toastError: false,
      done: () => { this.target.set(null); this.list.reload(); this.loadSummary(); },
    });
  }
}
