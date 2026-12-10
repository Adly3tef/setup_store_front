import { ImgPipe } from '../../../shared/pipes/img.pipe';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BehaviorSubject, Observable, catchError, combineLatest, distinctUntilChanged, map, of, startWith, switchMap } from 'rxjs';
import { STORE_NAME } from '../../../core/config/store';
import { Order } from '../../../shared/models/order';
import { localized } from '../../../shared/utils/localized';
import { formatEgp } from '../../../shared/utils/money';
import { OrderTotals } from '../order-totals/order-totals';
import { OrdersService } from '../orders.service';
import { ORDER_STATUS_LABELS, PAYMENT_LABELS } from '../../../shared/constants/order-status';
import { STORE_PATHS } from '../store-paths';
import { SUCCESS_TEXT } from './order-success.config';

type SuccessState =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'error' }
  | { status: 'ready'; order: Order };

/** صفحة /order-success/:id بعد إتمام الطلب: رقم الطلب والمنتجات والعنوان والإجمالي. بتجيب الطلب من الباك فبتشتغل حتى لو العميل عمل refresh. */
@Component({
  selector: 'app-order-success',
  imports: [ImgPipe, RouterLink, OrderTotals],
  templateUrl: './order-success.html',
  styleUrl: './order-success.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderSuccess {
  private readonly route = inject(ActivatedRoute);
  private readonly orders = inject(OrdersService);

  protected readonly text = SUCCESS_TEXT;
  protected readonly storePath = STORE_PATHS.store;
  protected readonly label = localized;
  protected readonly money = formatEgp;
  protected readonly payments = PAYMENT_LABELS;

  private readonly reload$ = new BehaviorSubject<void>(undefined);

  protected readonly state = toSignal<SuccessState, SuccessState>(
    combineLatest([this.route.paramMap.pipe(map((p) => p.get('id') ?? ''), distinctUntilChanged()), this.reload$]).pipe(
      switchMap(([id]) => this.load(id)),
    ),
    { initialValue: { status: 'loading' } },
  );
  protected readonly order = computed(() => {
    const s = this.state();
    return s.status === 'ready' ? s.order : null;
  });
  protected readonly statusLabel = computed(() => (this.order() ? ORDER_STATUS_LABELS[this.order()!.status] : ''));

  constructor() {
    inject(Title).setTitle(`${SUCCESS_TEXT.title} | ${STORE_NAME}`);
  }

  protected retry(): void { this.reload$.next(); }

  private load(id: string): Observable<SuccessState> {
    return this.orders.byId(id).pipe(
      map((order): SuccessState => ({ status: 'ready', order })),
      catchError((err: unknown) => of<SuccessState>({ status: err instanceof HttpErrorResponse && (err.status === 404 || err.status === 400) ? 'notFound' : 'error' })),
      startWith<SuccessState>({ status: 'loading' }),
    );
  }
}
