import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ImgPipe } from '../../../shared/pipes/img.pipe';
import { formatDateTime } from '../../../shared/utils/date';
import { localized } from '../../../shared/utils/localized';
import { formatEgp } from '../../../shared/utils/money';
import { ADMIN_PATHS } from '../admin-paths';
import { AdminSalesService } from '../admin-sales.service';
import { SalesReport, TopChannel, TopProduct } from '../admin.models';
import { apiMessage } from '../shared/action-runner';
import { PageHeader } from '../shared/page-header';
import { StateBox } from '../shared/state-box';

const CHANNELS: { value: TopChannel; label: string }[] = [
  { value: 'all', label: 'الكل' }, { value: 'employees', label: 'الفرع' }, { value: 'online', label: 'أونلاين' },
];

/** تقرير مبيعات الفرع (فترة + رسم يومي + حسب الموظف + المخزون) وأكثر المنتجات مبيعًا. */
@Component({
  selector: 'adm-reports',
  imports: [RouterLink, PageHeader, StateBox, ImgPipe],
  templateUrl: './reports.html',
  styleUrl: './reports.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Reports {
  private readonly service = inject(AdminSalesService);
  protected readonly paths = ADMIN_PATHS;
  protected readonly money = formatEgp;
  protected readonly when = formatDateTime;
  protected readonly label = localized;
  protected readonly ranges = [7, 30, 90] as const;
  protected readonly channels = CHANNELS;

  protected readonly days = signal<number>(30);
  protected readonly report = signal<SalesReport | null>(null);
  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly error = signal('');
  protected readonly channel = signal<TopChannel>('all');
  protected readonly top = signal<TopProduct[] | null>(null);
  protected readonly topError = signal('');

  protected readonly bars = computed(() => {
    const daily = this.report()?.daily ?? [];
    const max = Math.max(1, ...daily.map((d) => d.amount));
    return daily.map((d) => ({ ...d, h: Math.max(d.amount ? 4 : 0, Math.round((d.amount / max) * 100)) }));
  });

  constructor() { this.load(); this.loadTop(); }

  protected setDays(n: number): void { this.days.set(n); this.load(); }
  protected setChannel(c: TopChannel): void { this.channel.set(c); this.loadTop(); }

  protected load(): void {
    this.state.set('loading');
    this.service.report(this.days()).subscribe({
      next: (r) => { this.report.set(r); this.state.set('ready'); },
      error: (e: unknown) => { this.error.set(apiMessage(e, 'تعذّر تحميل التقرير.')); this.state.set('error'); },
    });
  }

  protected loadTop(): void {
    this.top.set(null); this.topError.set('');
    this.service.topProducts(this.channel()).subscribe({
      next: (t) => this.top.set(t),
      error: (e: unknown) => this.topError.set(apiMessage(e, 'تعذّر تحميل الأكثر مبيعًا.')),
    });
  }

  protected shortDay(day: string): string { return day.slice(5).replace('-', '/'); }
}
