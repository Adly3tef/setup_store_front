import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { BehaviorSubject, catchError, combineLatest, map, of, startWith, switchMap, tap } from 'rxjs';
import { ORDER_STATUS_LABELS, PAYMENT_LABELS, PAYMENT_STATUS_LABELS } from '../../../shared/constants/order-status';
import { OrderStatus } from '../../../shared/models/order';
import { formatDateTime } from '../../../shared/utils/date';
import { localized } from '../../../shared/utils/localized';
import { formatEgp } from '../../../shared/utils/money';
import { OrderStatusBadge } from '../../../shared/ui/order-status-badge';
import { ADMIN_PATHS } from '../admin-paths';
import { AdminOrdersService } from '../admin-orders.service';
import { AdminOrder } from '../admin.models';
import { ActionRunner, apiMessage } from '../shared/action-runner';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { NotifyButton } from '../shared/notify-button';
import { PageHeader } from '../shared/page-header';
import { StateBox } from '../shared/state-box';

/** الحالة اللي بعد كل حالة (الباك بيسمح بالتقدّم خطوة خطوة بس) + اسم الزرار */
const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  pending: { to: 'confirmed', label: 'تأكيد الطلب' },
  confirmed: { to: 'processing', label: 'بدء التجهيز' },
  processing: { to: 'out_for_delivery', label: 'خرج للتوصيل' },
  out_for_delivery: { to: 'delivered', label: 'تم التسليم' },
};

type View = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; order: AdminOrder };

type Dialog = 'cancel' | 'collect' | null;

/** تفاصيل طلب للأدمن: بيانات العميل والمنتجات، تقدّم الحالة، تحصيل الكاش، الإلغاء، سجل الحالات. */
@Component({
  selector: 'adm-order-details',
  imports: [OrderStatusBadge, PageHeader, StateBox, ConfirmDialog, NotifyButton],
  templateUrl: './order-details.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderDetails {
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(AdminOrdersService);
  protected readonly act = new ActionRunner();

  protected readonly listPath = ADMIN_PATHS.orders;
  protected readonly statusLabels = ORDER_STATUS_LABELS;
  protected readonly paymentLabels = PAYMENT_LABELS;
  protected readonly paymentStatusLabels = PAYMENT_STATUS_LABELS;
  protected readonly label = localized;
  protected readonly money = formatEgp;
  protected readonly date = formatDateTime;

  private readonly reload$ = new BehaviorSubject<void>(undefined);
  /** بعد أي عملية ناجحة بنحط الطلب المحدّث هنا بدل ما نعمل GET تاني */
  private readonly updated = signal<AdminOrder | null>(null);

  protected readonly dialog = signal<Dialog>(null);

  private readonly loaded = toSignal<View, View>(
    combineLatest([this.route.paramMap.pipe(map((p) => p.get('id') ?? '')), this.reload$]).pipe(
      tap(() => this.updated.set(null)),
      switchMap(([id]) =>
        this.service.byId(id).pipe(
          map((order): View => ({ status: 'ready', order })),
          catchError((err: unknown) => of<View>({ status: 'error', message: apiMessage(err, 'الطلب مش موجود أو حصلت مشكلة.') })),
          startWith<View>({ status: 'loading' }),
        ),
      ),
    ),
    { initialValue: { status: 'loading' } },
  );

  protected readonly view = computed<View>(() => {
    const u = this.updated();
    return u ? { status: 'ready', order: u } : this.loaded();
  });
  protected readonly order = computed(() => {
    const v = this.view();
    return v.status === 'ready' ? v.order : null;
  });
  protected readonly next = computed(() => {
    const o = this.order();
    return o ? NEXT[o.status] ?? null : null;
  });
  /** الإلغاء مسموح قبل التسليم وقبل تحصيل الكاش */
  protected readonly canCancel = computed(() => {
    const o = this.order();
    return !!o && o.status !== 'delivered' && o.status !== 'cancelled' && o.paymentStatus !== 'paid';
  });
  /** تحصيل الكاش: بعد خروج الطلب للتوصيل وقبل ما يتحصّل */
  protected readonly canCollect = computed(() => {
    const o = this.order();
    return !!o && (o.status === 'out_for_delivery' || o.status === 'delivered') && o.paymentStatus === 'unpaid';
  });
  protected readonly history = computed(() => [...(this.order()?.statusHistory ?? [])].reverse());

  protected reload(): void { this.reload$.next(); }

  protected advance(): void {
    const o = this.order();
    const n = this.next();
    if (!o || !n) return;
    this.act.run('status', this.service.setStatus(o._id, n.to), { ok: 'تم تحديث حالة الطلب', done: (r) => this.updated.set(r) });
  }

  protected readonly invoiceLabels = { pending: 'في الانتظار', sending: 'جاري الإرسال', sent: 'اتبعتت', failed: 'فشلت' } as const;

  protected resendInvoice(): void {
    const o = this.order()!;
    this.act.run('invoice', this.service.resendInvoice(o._id), { ok: 'اتطلب إرسال الفاتورة', done: (r) => this.updated.set(r) });
  }

  protected openDialog(d: Dialog): void { this.act.clearError(); this.dialog.set(d); }
  protected closeDialog(): void { this.dialog.set(null); }

  protected confirmCollect(): void {
    const o = this.order();
    if (!o) return;
    this.act.run('collect', this.service.collectPayment(o._id), {
      ok: 'تم تسجيل تحصيل المبلغ', toastError: false,
      done: (r) => { this.updated.set(r); this.closeDialog(); },
    });
  }

  protected confirmCancel(reason: string): void {
    const o = this.order();
    if (!o) return;
    this.act.run('cancel', this.service.cancel(o._id, reason || undefined), {
      ok: 'تم إلغاء الطلب', toastError: false,
      done: (r) => { this.updated.set(r); this.closeDialog(); },
    });
  }

  protected personName(by: unknown): string {
    return by && typeof by === 'object' && 'name' in by ? String((by as { name: string }).name) : '';
  }
}
