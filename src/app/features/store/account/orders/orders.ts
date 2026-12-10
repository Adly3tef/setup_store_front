import { ImgPipe } from '../../../../shared/pipes/img.pipe';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BehaviorSubject, Observable, catchError, combineLatest, distinctUntilChanged, map, of, startWith, switchMap } from 'rxjs';
import { PageMeta } from '../../../../core/api/api-response';
import { STORE_NAME } from '../../../../core/config/store';
import { Order, OrderStatus } from '../../../../shared/models/order';
import { formatDate } from '../../../../shared/utils/date';
import { localized } from '../../../../shared/utils/localized';
import { formatEgp } from '../../../../shared/utils/money';
import { OrderStatusBadge } from '../../../../shared/ui/order-status-badge';
import { ORDER_STATUS_LABELS, ORDER_STEPS } from '../../../../shared/constants/order-status';
import { Pagination } from '../../../../shared/ui/pagination/pagination';
import { OrdersService } from '../../orders.service';
import { STORE_PATHS } from '../../store-paths';
import { ORDERS_TEXT } from '../account.messages';

const PAGE_SIZE = 8;
const FILTERS: readonly OrderStatus[] = [...ORDER_STEPS, 'cancelled'];

type OrdersState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; orders: Order[]; meta: PageMeta };

function parseStatus(raw: string | null): OrderStatus | undefined {
  return FILTERS.find((s) => s === raw);
}
function parsePage(raw: string | null): number {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

/** طلباتي: قايمة بالأحدث أولاً، فلتر بالحالة وترقيم صفحات. الحالة والصفحة في الرابط (?status=&page=). */
@Component({
  selector: 'app-orders',
  imports: [ImgPipe, RouterLink, OrderStatusBadge, Pagination],
  templateUrl: './orders.html',
  styleUrl: './orders.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Orders {
  private readonly route = inject(ActivatedRoute);
  private readonly orders = inject(OrdersService);

  protected readonly text = ORDERS_TEXT;
  protected readonly storePath = STORE_PATHS.store;
  protected readonly ordersPath = STORE_PATHS.accountOrders;
  protected readonly filters = FILTERS.map((value) => ({ value, label: ORDER_STATUS_LABELS[value] }));
  protected readonly label = localized;
  protected readonly money = formatEgp;
  protected readonly date = formatDate;

  private readonly reload$ = new BehaviorSubject<void>(undefined);

  private readonly query$ = this.route.queryParamMap.pipe(
    map((p) => ({ status: parseStatus(p.get('status')), page: parsePage(p.get('page')) })),
    distinctUntilChanged((a, b) => a.status === b.status && a.page === b.page),
  );

  protected readonly query = toSignal(this.query$, {
    initialValue: { status: parseStatus(this.route.snapshot.queryParamMap.get('status')), page: parsePage(this.route.snapshot.queryParamMap.get('page')) },
  });

  protected readonly state = toSignal<OrdersState, OrdersState>(
    combineLatest([this.query$, this.reload$]).pipe(switchMap(([q]) => this.load(q))),
    { initialValue: { status: 'loading' } },
  );

  protected readonly ready = computed(() => {
    const s = this.state();
    return s.status === 'ready' ? s : null;
  });

  constructor() {
    inject(Title).setTitle(`${ORDERS_TEXT.title} | ${STORE_NAME}`);
  }

  protected retry(): void { this.reload$.next(); }

  protected filterParams(status: OrderStatus | undefined): { status: OrderStatus | null } {
    return { status: status ?? null };
  }

  protected thumbs(order: Order) { return order.items.slice(0, 3); }
  protected more(order: Order): number { return Math.max(0, order.items.length - 3); }
  protected count(order: Order): number { return order.items.reduce((n, i) => n + i.quantity, 0); }

  private load(q: { status?: OrderStatus; page: number }): Observable<OrdersState> {
    return this.orders.list({ page: q.page, limit: PAGE_SIZE, status: q.status }).pipe(
      map((res): OrdersState => ({ status: 'ready', orders: res.data, meta: res.meta })),
      catchError(() => of<OrdersState>({ status: 'error' })),
      startWith<OrdersState>({ status: 'loading' }),
    );
  }
}
