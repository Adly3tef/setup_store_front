import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatDateTime } from '../../../shared/utils/date';
import { localized } from '../../../shared/utils/localized';
import { formatEgp } from '../../../shared/utils/money';
import { apiMessage } from '../../admin/shared/action-runner';
import { PageHeader } from '../../admin/shared/page-header';
import { StateBox } from '../../admin/shared/state-box';
import { SALE_STATUS } from '../../../shared/constants/sale-status';
import { POS_PATHS } from '../pos-paths';
import { PosDashboard as Data } from '../pos.models';
import { PosService } from '../pos.service';

/** لوحة الموظف: مبيعات النهارده والفترة والإجمالي + رسم يومي + آخر 5 مبيعات. */
@Component({
  selector: 'pos-dashboard',
  imports: [RouterLink, PageHeader, StateBox],
  templateUrl: './pos-dashboard.html',
  styleUrl: './pos-dashboard.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PosDashboard {
  private readonly service = inject(PosService);
  protected readonly paths = POS_PATHS;
  protected readonly money = formatEgp;
  protected readonly when = formatDateTime;
  protected readonly label = localized;
  protected readonly status = SALE_STATUS;
  protected readonly ranges = [7, 30, 90] as const;

  protected readonly days = signal<number>(30);
  protected readonly data = signal<Data | null>(null);
  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly error = signal('');
  /** ارتفاع العمود كنسبة من أعلى يوم */
  protected readonly bars = computed(() => {
    const daily = this.data()?.daily ?? [];
    const max = Math.max(1, ...daily.map((d) => d.amount));
    return daily.map((d) => ({ ...d, h: Math.max(d.amount ? 4 : 0, Math.round((d.amount / max) * 100)) }));
  });

  constructor() { this.load(); }

  protected setDays(n: number): void { this.days.set(n); this.load(); }

  protected load(): void {
    this.state.set('loading');
    this.service.dashboard(this.days()).subscribe({
      next: (d) => { this.data.set(d); this.state.set('ready'); },
      error: (e: unknown) => { this.error.set(apiMessage(e, 'تعذّر تحميل اللوحة.')); this.state.set('error'); },
    });
  }

  protected shortDay(day: string): string { return day.slice(5).replace('-', '/'); }
}
