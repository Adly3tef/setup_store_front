import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { SALE_STATUS } from '../../../shared/constants/sale-status';
import { Sale } from '../../../shared/models/sale';
import { formatDateTime } from '../../../shared/utils/date';
import { localized } from '../../../shared/utils/localized';
import { formatEgp } from '../../../shared/utils/money';
import { ADMIN_PATHS } from '../admin-paths';
import { AdminSalesService } from '../admin-sales.service';
import { ActionRunner, apiMessage } from '../shared/action-runner';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { PageHeader } from '../shared/page-header';
import { PurgeButton } from '../shared/purge-button';
import { StateBox } from '../shared/state-box';

/** تفاصيل بيع فرع (أدمن): بيانات الموظف، مين سجّل كل مرتجع، وتسجيل مرتجع. */
@Component({
  selector: 'adm-sale-details',
  imports: [RouterLink, PageHeader, StateBox, ConfirmDialog, PurgeButton],
  templateUrl: './sale-details.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminSaleDetails {
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(AdminSalesService);
  private readonly router = inject(Router);
  protected afterDelete(): void { void this.router.navigateByUrl(ADMIN_PATHS.sales); }
  protected readonly act = new ActionRunner();
  protected readonly paths = ADMIN_PATHS;
  protected readonly money = formatEgp;
  protected readonly when = formatDateTime;
  protected readonly label = localized;
  protected readonly status = SALE_STATUS;
  protected readonly invoiceLabels = { pending: 'في الانتظار', sending: 'جاري الإرسال', sent: 'اتبعتت', failed: 'فشلت' } as const;

  private readonly id = toSignal(this.route.paramMap.pipe(map((p) => p.get('id') ?? '')), { initialValue: this.route.snapshot.paramMap.get('id') ?? '' });
  protected readonly sale = signal<Sale | null>(null);
  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly loadError = signal('');
  protected readonly returning = signal(false);
  protected readonly qtys = signal<number[]>([]);
  protected readonly canReturn = computed(() => !!this.sale()?.items.some((i) => i.quantity - i.returnedQty > 0));
  protected readonly employee = computed(() => { const e = this.sale()?.employee; return e && typeof e === 'object' ? e : null; });
  private last: { fp: string; key: string } | null = null;

  constructor() { this.load(); }

  protected load(): void {
    this.state.set('loading');
    this.service.byId(this.id()).subscribe({
      next: (s) => { this.sale.set(s); this.state.set('ready'); },
      error: (e: unknown) => { this.loadError.set(apiMessage(e, 'البيع مش موجود.')); this.state.set('error'); },
    });
  }

  protected remaining(i: number): number { const l = this.sale()?.items[i]; return l ? l.quantity - l.returnedQty : 0; }
  protected by(r: { by?: { name?: string } | string }): string { return typeof r.by === 'object' ? (r.by?.name ?? '') : ''; }

  protected open(): void { this.act.clearError(); this.qtys.set((this.sale()?.items ?? []).map(() => 0)); this.returning.set(true); }
  protected setQty(i: number, e: Event): void {
    const el = e.target as HTMLInputElement;
    const n = Math.min(Math.max(0, Math.trunc(Number(el.value)) || 0), this.remaining(i));
    el.value = String(n);
    this.qtys.update((q) => q.map((v, idx) => (idx === i ? n : v)));
  }
  protected all(): void { this.qtys.set((this.sale()?.items ?? []).map((_, i) => this.remaining(i))); }

  protected confirm(reason: string): void {
    const s = this.sale()!;
    const items = s.items.map((l, i) => ({ productId: l.product, quantity: this.qtys()[i] })).filter((l) => l.quantity > 0);
    if (!items.length) { this.act.error.set('اختار كمية مرتجعة لصنف واحد على الأقل.'); return; }
    const body = { items, reason: reason.trim() };
    const fp = JSON.stringify(body);
    if (this.last?.fp !== fp) this.last = { fp, key: crypto.randomUUID() };
    this.act.run('return', this.service.createReturn(s._id, body, this.last.key), {
      ok: 'اتسجّل المرتجع', toastError: false,
      done: () => { this.last = null; this.returning.set(false); this.load(); },
    });
  }
  protected close(): void { this.returning.set(false); }

  protected resend(): void {
    const s = this.sale();
    if (!s) return;
    this.act.run('resend', this.service.resendInvoice(s._id), { ok: 'اتبعتت الفاتورة على الإيميل', done: () => this.load() });
  }
}
