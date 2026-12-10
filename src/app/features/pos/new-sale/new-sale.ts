import { ChangeDetectionStrategy, Component, DestroyRef, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, catchError, debounceTime, of, switchMap, tap } from 'rxjs';
import { ImgPipe } from '../../../shared/pipes/img.pipe';
import { localized } from '../../../shared/utils/localized';
import { formatEgp } from '../../../shared/utils/money';
import { ActionRunner, apiMessage } from '../../admin/shared/action-runner';
import { PageHeader } from '../../admin/shared/page-header';
import { POS_PATHS } from '../pos-paths';
import { PosProduct, Sale, SalePayload } from '../pos.models';
import { PosService, newIdempotencyKey } from '../pos.service';

interface CartLine { product: PosProduct; qty: number }

const PHONE_RE = /^(\+?20|0)?1[0125]\d{8}$/;
const MAX_LINES = 30;

/**
 * شاشة البيع: بحث منتجات (المتاح بس) → سلة → بيانات عميل اختيارية وكوبون → تسجيل.
 * الباك هو اللي بيحسب الخصم والإجمالي النهائي ويخصم المخزون؛ إحنا بنعرض المجموع التقديري بس.
 * Idempotency-Key بيتجدّد مع أي تغيير في البيانات، ولو الطلب فشل بسبب الشبكة وأعدنا الإرسال بنفس البيانات بيتعاد بنفس المفتاح.
 */
@Component({
  selector: 'pos-new-sale',
  imports: [ReactiveFormsModule, RouterLink, PageHeader, ImgPipe],
  templateUrl: './new-sale.html',
  styleUrl: './new-sale.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewSale {
  private readonly service = inject(PosService);
  private readonly nn = inject(FormBuilder).nonNullable;
  protected readonly act = new ActionRunner();
  protected readonly paths = POS_PATHS;
  protected readonly money = formatEgp;
  protected readonly label = localized;

  // ---- المنتجات ----
  protected readonly query = signal('');
  protected readonly page = signal(1);
  protected readonly pages = signal(1);
  protected readonly results = signal<PosProduct[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal('');
  private readonly search$ = new Subject<{ q: string; page: number }>();

  // ---- السلة ----
  protected readonly cart = signal<CartLine[]>([]);
  protected readonly subtotal = computed(() => this.cart().reduce((s, l) => s + l.product.unitPrice * l.qty, 0));
  protected readonly pieces = computed(() => this.cart().reduce((s, l) => s + l.qty, 0));
  protected readonly inCart = computed(() => new Map(this.cart().map((l) => [l.product._id, l.qty])));

  protected readonly form = this.nn.group({
    name: ['', Validators.maxLength(80)],
    phone: ['', Validators.pattern(PHONE_RE)],
    email: ['', [Validators.email, Validators.maxLength(254)]],
    coupon: ['', Validators.pattern(/^[A-Za-z0-9_-]{3,30}$/)],
    notes: ['', Validators.maxLength(300)],
  });

  protected readonly done = signal<{ sale: Sale; replayed: boolean } | null>(null);
  private last: { fp: string; key: string } | null = null;

  constructor() {
    this.search$.pipe(
      debounceTime(250),
      tap(() => { this.loading.set(true); this.loadError.set(''); }),
      switchMap((s) => this.service.products(s.q, s.page).pipe(catchError((e: unknown) => { this.loadError.set(apiMessage(e, 'تعذّر تحميل المنتجات.')); return of(null); }))),
      takeUntilDestroyed(inject(DestroyRef)),
    ).subscribe((res) => {
      this.loading.set(false);
      if (res) { this.results.set(res.items); this.pages.set(res.meta.pages); }
    });
    this.fetch();
  }

  protected onSearch(e: Event): void { this.query.set((e.target as HTMLInputElement).value.trim()); this.page.set(1); this.fetch(); }
  protected go(p: number): void { this.page.set(p); this.fetch(); }
  private fetch(): void { this.search$.next({ q: this.query(), page: this.page() }); }
  protected retry(): void { this.fetch(); }

  // ---- السلة ----
  protected add(p: PosProduct): void {
    const cur = this.cart();
    const i = cur.findIndex((l) => l.product._id === p._id);
    if (i >= 0) { this.setQty(i, cur[i].qty + 1); return; }
    if (cur.length >= MAX_LINES) { this.act.error.set(`الحد الأقصى ${MAX_LINES} صنف في البيع الواحد.`); return; }
    this.act.clearError();
    this.cart.set([...cur, { product: p, qty: 1 }]);
  }

  protected setQty(i: number, n: number): void {
    const cur = this.cart();
    const line = cur[i];
    if (!line) return;
    const qty = Math.min(Math.max(1, Math.trunc(Number(n)) || 1), line.product.stock);
    this.cart.set(cur.map((l, idx) => (idx === i ? { ...l, qty } : l)));
  }

  protected onQty(i: number, e: Event): void {
    const el = e.target as HTMLInputElement;
    this.setQty(i, Number(el.value));
    el.value = String(this.cart()[i]?.qty ?? 1);
  }

  protected remove(i: number): void { this.cart.set(this.cart().filter((_, idx) => idx !== i)); }
  protected clear(): void { this.cart.set([]); this.form.reset(); this.act.clearError(); this.last = null; }

  // ---- التسجيل ----
  protected get phoneMissingForCoupon(): boolean {
    const v = this.form.getRawValue();
    return !!v.coupon.trim() && !v.phone.trim();
  }

  private payload(): SalePayload {
    const v = this.form.getRawValue();
    const customer = { ...(v.name.trim() && { name: v.name.trim() }), ...(v.phone.trim() && { phone: v.phone.trim() }), ...(v.email.trim() && { email: v.email.trim() }) };
    return {
      items: this.cart().map((l) => ({ productId: l.product._id, quantity: l.qty })),
      ...(v.coupon.trim() && { couponCode: v.coupon.trim().toUpperCase() }),
      ...(Object.keys(customer).length && { customer }),
      ...(v.notes.trim() && { notes: v.notes.trim() }),
    };
  }

  protected submit(): void {
    if (!this.cart().length) { this.act.error.set('ضيف منتج واحد على الأقل.'); return; }
    if (this.form.invalid) { this.form.markAllAsTouched(); this.act.error.set('في حقول محتاجة تصحيح.'); return; }
    if (this.phoneMissingForCoupon) { this.form.controls.phone.markAsTouched(); this.act.error.set('رقم موبايل العميل مطلوب لاستخدام الكوبون.'); return; }
    const body = this.payload();
    const fp = JSON.stringify(body);
    if (this.last?.fp !== fp) this.last = { fp, key: newIdempotencyKey() };
    this.act.run('sale', this.service.createSale(body, this.last.key), {
      toastError: false,
      ok: 'اتسجّل البيع',
      done: (res) => {
        this.done.set(res);
        this.last = null;
        this.cart.set([]);
        this.form.reset();
        this.fetch();
      },
      failed: () => this.fetch(), // المخزون ممكن يكون اتغيّر
    });
  }

  protected newSale(): void { this.done.set(null); this.act.clearError(); }
}
