import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BehaviorSubject, Observable, catchError, combineLatest, distinctUntilChanged, map, of, startWith, switchMap } from 'rxjs';
import { PageMeta } from '../../../../core/api/api-response';
import { STORE_NAME } from '../../../../core/config/store';
import { FitoutListItem, FitoutStatus } from '../../../../shared/models/fitout';
import { formatDate } from '../../../../shared/utils/date';
import { localized } from '../../../../shared/utils/localized';
import { FITOUT_STATUS_LABELS } from '../../../../shared/constants/fitout-status';
import { FitoutStatusBadge } from '../../../../shared/ui/fitout-status-badge';
import { FitoutService } from '../../fitout/fitout.service';
import { Pagination } from '../../../../shared/ui/pagination/pagination';
import { STORE_PATHS } from '../../store-paths';

const PAGE_SIZE = 8;
const FILTERS = Object.keys(FITOUT_STATUS_LABELS) as FitoutStatus[];

type State = { status: 'loading' } | { status: 'error' } | { status: 'ready'; items: FitoutListItem[]; meta: PageMeta };

const parseStatus = (raw: string | null): FitoutStatus | undefined => FILTERS.find((s) => s === raw);
const parsePage = (raw: string | null): number => { const n = Number(raw); return Number.isInteger(n) && n >= 1 ? n : 1; };

/** طلبات التجهيز بتاعتي: المسودات والمرسل، بفلتر الحالة وترقيم صفحات (في الرابط). المسودة بتفتح الفورم، والباقي التفاصيل. */
@Component({
  selector: 'app-fitout-requests',
  imports: [RouterLink, FitoutStatusBadge, Pagination],
  templateUrl: './fitout-requests.html',
  styleUrl: './fitout-requests.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FitoutRequests {
  private readonly route = inject(ActivatedRoute);
  private readonly fitout = inject(FitoutService);
  private readonly reload$ = new BehaviorSubject<void>(undefined);

  protected readonly label = localized;
  protected readonly date = formatDate;
  protected readonly listPath = STORE_PATHS.accountFitout;
  protected readonly formPath = STORE_PATHS.fitoutRequest;
  protected readonly startPath = STORE_PATHS.fitout;
  protected readonly filters = FILTERS.map((value) => ({ value, label: FITOUT_STATUS_LABELS[value] }));

  private readonly query$ = this.route.queryParamMap.pipe(
    map((p) => ({ status: parseStatus(p.get('status')), page: parsePage(p.get('page')) })),
    distinctUntilChanged((a, b) => a.status === b.status && a.page === b.page),
  );
  protected readonly query = toSignal(this.query$, {
    initialValue: { status: parseStatus(this.route.snapshot.queryParamMap.get('status')), page: parsePage(this.route.snapshot.queryParamMap.get('page')) },
  });
  protected readonly state = toSignal<State, State>(
    combineLatest([this.query$, this.reload$]).pipe(switchMap(([q]) => this.load(q))),
    { initialValue: { status: 'loading' } },
  );
  protected readonly ready = computed(() => {
    const s = this.state();
    return s.status === 'ready' ? s : null;
  });

  constructor() { inject(Title).setTitle(`طلبات التجهيز | ${STORE_NAME}`); }

  protected retry(): void { this.reload$.next(); }
  protected filterParams(status: FitoutStatus | undefined): { status: FitoutStatus | null } { return { status: status ?? null }; }
  protected link(item: FitoutListItem): string[] {
    return item.status === 'draft' ? [STORE_PATHS.fitoutRequest, item._id] : [STORE_PATHS.accountFitout, item._id];
  }

  private load(q: { status?: FitoutStatus; page: number }): Observable<State> {
    return this.fitout.list({ page: q.page, limit: PAGE_SIZE, status: q.status }).pipe(
      map((res): State => ({ status: 'ready', items: res.data, meta: res.meta })),
      catchError(() => of<State>({ status: 'error' })),
      startWith<State>({ status: 'loading' }),
    );
  }
}
