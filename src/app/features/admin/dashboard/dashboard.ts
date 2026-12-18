import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BehaviorSubject, catchError, combineLatest, distinctUntilChanged, map, of, startWith, switchMap } from 'rxjs';
import { ORDER_STATUS_LABELS } from '../../../shared/constants/order-status';
import { FITOUT_STATUS_LABELS } from '../../../shared/constants/fitout-status';
import { FitoutStatus } from '../../../shared/models/fitout';
import { OrderStatus } from '../../../shared/models/order';
import { localized } from '../../../shared/utils/localized';
import { formatEgp } from '../../../shared/utils/money';
import { ADMIN_PATHS } from '../admin-paths';
import { AdminDashboardService } from '../admin-dashboard.service';
import { Dashboard as DashboardData, DashboardDay } from '../admin.models';
import { apiMessage } from '../shared/action-runner';
import { PageHeader } from '../shared/page-header';
import { StateBox } from '../shared/state-box';
import { BarChart, ChartPoint } from './bar-chart';

const RANGES = [7, 30, 90] as const;
const DAY_LABEL = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', timeZone: 'UTC' });

interface Metric { key: string; label: string; value: (d: DashboardDay) => number; money: boolean }
const METRICS: readonly Metric[] = [
  { key: 'orders', label: 'عدد الطلبات', value: (d) => d.orders, money: false },
  { key: 'sales', label: 'قيمة المبيعات', value: (d) => d.ordersValue, money: true },
  { key: 'collected', label: 'المحصّل كاش', value: (d) => d.collected, money: true },
  { key: 'fitout', label: 'طلبات التجهيز', value: (d) => d.fitoutSubmitted, money: false },
  { key: 'visitors', label: 'الزوّار', value: (d) => d.visitors, money: false },
  { key: 'visits', label: 'مرات الدخول', value: (d) => d.visits, money: false },
];

type View = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: DashboardData };

function parseDays(raw: string | null): number {
  const n = Number(raw);
  return (RANGES as readonly number[]).includes(n) ? n : 30;
}

/** الرئيسية: مؤشرات اللي محتاج تدخّل دلوقتي + أرقام الفترة + رسم يومي + تنبيهات المخزون. الفترة في الرابط (?days=). */
@Component({
  selector: 'adm-dashboard',
  host: { class: 'adm-dash' },
  imports: [RouterLink, PageHeader, StateBox, BarChart],
  templateUrl: './dashboard.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(AdminDashboardService);
  private readonly reload$ = new BehaviorSubject<void>(undefined);

  protected readonly ranges = RANGES;
  protected readonly metrics = METRICS;
  protected readonly paths = ADMIN_PATHS;
  protected readonly money = formatEgp;
  protected readonly label = localized;
  protected readonly metric = signal<Metric>(METRICS[0]);

  protected readonly days = toSignal(
    this.route.queryParamMap.pipe(map((p) => parseDays(p.get('days')))),
    { initialValue: parseDays(this.route.snapshot.queryParamMap.get('days')) },
  );

  protected readonly view = toSignal<View, View>(
    combineLatest([toObservableDays(this.route), this.reload$]).pipe(
      switchMap(([days]) =>
        this.service.get(days).pipe(
          map((data): View => ({ status: 'ready', data })),
          catchError((err: unknown) => of<View>({ status: 'error', message: apiMessage(err) })),
          startWith<View>({ status: 'loading' }),
        ),
      ),
    ),
    { initialValue: { status: 'loading' } },
  );

  protected readonly data = computed(() => {
    const v = this.view();
    return v.status === 'ready' ? v.data : null;
  });

  protected readonly points = computed<ChartPoint[]>(() => {
    const d = this.data();
    const m = this.metric();
    return d ? d.daily.map((row) => ({ label: DAY_LABEL.format(new Date(row.day)), value: m.value(row) })) : [];
  });
  protected readonly chartFormat = computed(() => (this.metric().money ? formatEgp : (n: number) => String(n)));

  /** متوسط مرات الدخول في اليوم (بنقرّبه لأقرب رقم صحيح) */
  protected readonly avgVisits = computed(() => {
    const d = this.data();
    return d && d.period.days ? Math.round(d.visits.inPeriod.visits / d.period.days) : 0;
  });

  protected readonly orderBars = computed(() => this.bars(this.data()?.orders.byStatus, ORDER_STATUS_LABELS));
  protected readonly fitoutBars = computed(() => this.bars(this.data()?.fitout.byStatus, FITOUT_STATUS_LABELS));

  private bars(counts: Record<string, number> | undefined, labels: Record<string, string> | Record<OrderStatus | FitoutStatus, string>) {
    if (!counts) return [];
    const rows = Object.entries(counts).map(([key, count]) => ({ key, count, label: (labels as Record<string, string>)[key] ?? key }));
    const max = Math.max(1, ...rows.map((r) => r.count));
    return rows.map((r) => ({ ...r, pct: (r.count / max) * 100 }));
  }

  protected setDays(days: number): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: { days: days === 30 ? null : days }, queryParamsHandling: 'merge' });
  }
  protected reload(): void { this.reload$.next(); }
}

function toObservableDays(route: ActivatedRoute) {
  return route.queryParamMap.pipe(map((p) => parseDays(p.get('days'))), distinctUntilChanged());
}
