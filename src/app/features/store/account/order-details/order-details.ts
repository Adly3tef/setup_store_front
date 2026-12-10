import { ImgPipe } from '../../../../shared/pipes/img.pipe';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, catchError, combineLatest, distinctUntilChanged, finalize, map, of, startWith, switchMap, tap } from 'rxjs';
import { parseApiError } from '../../../../core/api/api-error';
import { STORE_NAME } from '../../../../core/config/store';
import { Order } from '../../../../shared/models/order';
import { formatDateTime } from '../../../../shared/utils/date';
import { localized } from '../../../../shared/utils/localized';
import { formatEgp } from '../../../../shared/utils/money';
import { OrderStatusBadge } from '../../../../shared/ui/order-status-badge';
import { OrderTotals } from '../../order-totals/order-totals';
import { ORDER_STATUS_LABELS, ORDER_STEPS, PAYMENT_LABELS, PAYMENT_STATUS_LABELS } from '../../../../shared/constants/order-status';
import { OrdersService } from '../../orders.service';
import { STORE_PATHS } from '../../store-paths';
import { CANCEL_REASON_MAX, DETAILS_TEXT, cancelErrorMessage } from '../account.messages';

type DetailsState =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'error' }
  | { status: 'ready'; order: Order };

/** تفاصيل طلب: المنتجات والعنوان والمجموع ومسار الحالة، وإلغاء الطلب (وهو قيد المراجعة وغير مدفوع بس). */
@Component({
  selector: 'app-order-details',
  imports: [ImgPipe, RouterLink, ReactiveFormsModule, OrderStatusBadge, OrderTotals],
  templateUrl: './order-details.html',
  styleUrl: './order-details.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderDetails {
  private readonly route = inject(ActivatedRoute);
  private readonly orders = inject(OrdersService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly text = DETAILS_TEXT;
  protected readonly ordersPath = STORE_PATHS.accountOrders;
  protected readonly label = localized;
  protected readonly money = formatEgp;
  protected readonly dateTime = formatDateTime;
  protected readonly payments = PAYMENT_LABELS;
  protected readonly paymentStatuses = PAYMENT_STATUS_LABELS;
  protected readonly maxReason = CANCEL_REASON_MAX;

  private readonly reload$ = new BehaviorSubject<void>(undefined);
  /** الطلب بعد الإلغاء (رد الباك) بيحل محل اللي اتحمّل */
  private readonly updated = signal<Order | null>(null);
  protected readonly confirming = signal(false);
  protected readonly cancelling = signal(false);
  protected readonly cancelError = signal<string | null>(null);

  protected readonly state = toSignal<DetailsState, DetailsState>(
    combineLatest([this.route.paramMap.pipe(
        map((p) => p.get('id') ?? ''),
        distinctUntilChanged(),
        tap(() => { this.confirming.set(false); this.cancelError.set(null); }), // طلب تاني = نبدأ من الأول
      ), this.reload$]).pipe(
      switchMap(([id]) => {
        this.updated.set(null);
        return this.load(id);
      }),
    ),
    { initialValue: { status: 'loading' } },
  );

  protected readonly order = computed<Order | null>(() => {
    const s = this.state();
    return this.updated() ?? (s.status === 'ready' ? s.order : null);
  });

  /** خطوات المسار (الملغي بيعرض رسالة بدل المسار) */
  protected readonly steps = computed(() => {
    const status = this.order()?.status;
    const current = status ? ORDER_STEPS.indexOf(status) : -1;
    return ORDER_STEPS.map((step, i) => ({ step, label: ORDER_STATUS_LABELS[step], done: i < current, current: i === current }));
  });
  protected readonly canCancel = computed(() => {
    const o = this.order();
    return !!o && o.status === 'pending' && o.paymentStatus === 'unpaid';
  });
  protected readonly cancelledBy = computed(() => (this.order()?.cancelledBy === 'admin' ? DETAILS_TEXT.cancelledByStore : DETAILS_TEXT.cancelledByYou));

  protected readonly reason = new FormControl('', { nonNullable: true, validators: [Validators.maxLength(CANCEL_REASON_MAX)] });

  constructor() {
    inject(Title).setTitle(`${DETAILS_TEXT.orderNumber} | ${STORE_NAME}`);
  }

  protected retry(): void { this.reload$.next(); }

  protected askCancel(): void {
    this.cancelError.set(null);
    this.confirming.set(true);
  }

  protected dismissCancel(): void {
    this.confirming.set(false);
    this.cancelError.set(null);
  }

  protected confirmCancel(): void {
    const order = this.order();
    if (!order || this.cancelling()) return;
    if (this.reason.invalid) return this.reason.markAsTouched();

    this.cancelling.set(true);
    this.cancelError.set(null);
    this.orders.cancel(order._id, this.reason.value.trim() || undefined).pipe(
      finalize(() => this.cancelling.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (cancelled) => {
        this.updated.set(cancelled);
        this.confirming.set(false);
      },
      error: (err: unknown) => {
        const api = parseApiError(err);
        this.cancelError.set(cancelErrorMessage(api?.status ?? 0, api?.message ?? ''));
        // 409 يعني حالة الطلب اتغيرت (اتأكد أو اتدفع) فنحدّثه عشان الزر يختفي
        if (api?.status === 409) this.reload$.next();
      },
    });
  }

  private load(id: string): Observable<DetailsState> {
    return this.orders.byId(id).pipe(
      map((order): DetailsState => ({ status: 'ready', order })),
      catchError((err: unknown) => of<DetailsState>({ status: err instanceof HttpErrorResponse && (err.status === 404 || err.status === 400) ? 'notFound' : 'error' })),
      startWith<DetailsState>({ status: 'loading' }),
    );
  }
}
