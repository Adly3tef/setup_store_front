import { ImgPipe } from '../../../shared/pipes/img.pipe';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, Injector, OnInit, afterNextRender, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { catchError, finalize, of } from 'rxjs';
import { parseApiError } from '../../../core/api/api-error';
import { AuthService } from '../../../core/auth/auth.service';
import { CartService } from '../../../core/cart/cart.service';
import { STORE_NAME } from '../../../core/config/store';
import { CheckoutPayload } from '../../../shared/models/order';
import { localized } from '../../../shared/utils/localized';
import { formatEgp } from '../../../shared/utils/money';
import { GOVERNORATES } from '../../../shared/constants/governorates';
import { normalizePhone } from '../../../shared/utils/phone';
import { egPhone } from '../../../shared/validators/form.validators';
import { CatalogService } from '../catalog.service';
import { OrderTotals } from '../order-totals/order-totals';
import { OrdersService } from '../orders.service';
import { STORE_PATHS } from '../store-paths';
import {
  CHECKOUT_TEXT, CheckoutField, FIELD_LABELS, FIELD_MESSAGES, NOTES_MAX, OrderError, orderError,
} from './checkout.config';

/**
 * صفحة إتمام الطلب /checkout (محمية بتسجيل الدخول): بيانات الشحن، ملاحظات، ومراجعة الطلب. الدفع كاش عند الاستلام.
 * الأسعار والشحن والإجمالي من الباك (السلة + إعدادات الموقع)، والطلب بيتنشئ بـ POST /orders وبعده صفحة النجاح.
 */
@Component({
  selector: 'app-checkout',
  imports: [ImgPipe, ReactiveFormsModule, RouterLink, OrderTotals],
  templateUrl: './checkout.html',
  styleUrl: './checkout.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Checkout implements OnInit {
  private readonly cart = inject(CartService);
  private readonly orders = inject(OrdersService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  protected readonly text = CHECKOUT_TEXT;
  protected readonly labels = FIELD_LABELS;
  /** الحقول الاختيارية (تفاصيل/علامة) مخبية ورا رابط، وبتظهر لوحدها لو فيها قيمة */
  protected readonly moreOpen = signal(false);
  protected readonly governorates = GOVERNORATES;
  protected readonly notesMax = NOTES_MAX;
  protected readonly storePath = STORE_PATHS.store;
  protected readonly cartPath = STORE_PATHS.cart;
  protected readonly label = localized;
  protected readonly money = formatEgp;

  readonly form = inject(FormBuilder).nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    phone: ['', [egPhone]],
    governorate: ['', [Validators.required]],
    city: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
    street: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    details: ['', [Validators.maxLength(200)]],
    landmark: ['', [Validators.maxLength(100)]],
    notes: ['', [Validators.maxLength(NOTES_MAX)]],
  });

  // ===== السلة =====
  protected readonly status = this.cart.status;
  protected readonly view = this.cart.view;
  protected readonly items = computed(() => this.view()?.items ?? []);
  protected readonly isEmpty = computed(() => this.items().length === 0);
  protected readonly loading = computed(() => this.status() !== 'ready' && this.status() !== 'error' && !this.view());
  protected readonly loadFailed = computed(() => this.status() === 'error' && !this.view());
  protected readonly blocked = computed(() => !!this.view() && !this.view()!.canCheckout);

  protected readonly fee = toSignal(inject(CatalogService).settings().pipe(catchError(() => of(null))), { initialValue: null });
  protected readonly shippingFee = computed(() => this.fee()?.shippingFee ?? null);

  // ===== الإرسال =====
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly error = signal<OrderError | null>(null);
  protected readonly notesLength = signal(0);

  constructor() {
    inject(Title).setTitle(`${CHECKOUT_TEXT.title} | ${STORE_NAME}`);

    // الاسم والموبايل من الحساب (العميل يقدر يغيّرهم)
    const user = inject(AuthService).user();
    if (user) this.form.patchValue({ fullName: user.name ?? '', phone: user.phone ?? '' });

    this.form.controls.notes.valueChanges.pipe(takeUntilDestroyed()).subscribe((v) => this.notesLength.set(v.length));
  }

  /** نجيب السلة من جديد عشان الأسعار والمخزون تبقى حديثة قبل التأكيد */
  ngOnInit(): void { this.cart.refresh(); }

  protected retry(): void { this.cart.refresh(); }

  /** الحقل فيه خطأ ومتلمّس (أو اتعمل submit) */
  protected bad(c: AbstractControl): boolean { return c.invalid && (c.touched || this.submitted()); }

  protected msg(field: CheckoutField, c: AbstractControl): string {
    const server = c.errors?.['server'];
    if (typeof server === 'string') return server;
    const m = FIELD_MESSAGES[field];
    return c.errors?.['required'] ? (m.required ?? m.invalid) : m.invalid;
  }

  protected submit(): void {
    if (this.submitting() || this.blocked() || this.isEmpty()) return;
    this.submitted.set(true);
    this.error.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      if (this.form.controls.details.invalid || this.form.controls.landmark.invalid) this.moreOpen.set(true);
      this.focusFirstInvalid();
      return;
    }

    this.submitting.set(true);
    this.orders.create(this.payload()).pipe(
      finalize(() => this.submitting.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (order) => {
        // الباك فضّى السلة: نروح لصفحة النجاح (من غير ما الصفحة دي ترجع بزرار الرجوع) وبعدها نحدّث العدّاد
        void this.router.navigate([STORE_PATHS.orderSuccess, order._id], { replaceUrl: true });
        this.cart.refresh();
      },
      error: (err: unknown) => this.showError(err),
    });
  }

  private payload(): CheckoutPayload {
    const v = this.form.getRawValue();
    const optional = (s: string) => s.trim() || undefined;
    return {
      shippingAddress: {
        fullName: v.fullName.trim(),
        phone: normalizePhone(v.phone.trim()),
        governorate: v.governorate,
        city: v.city.trim(),
        street: v.street.trim(),
        ...(optional(v.details) && { details: v.details.trim() }),
        ...(optional(v.landmark) && { landmark: v.landmark.trim() }),
      },
      ...(optional(v.notes) && { notes: v.notes.trim() }),
    };
  }

  /** أخطاء الحقول تحت الحقل نفسه، وأي خطأ تاني في رسالة فوق الزرار */
  private showError(err: unknown): void {
    const api = parseApiError(err);
    let shown = 0;

    if (api?.status === 400) {
      for (const e of api.fieldErrors) {
        const name = e.field.split('.').pop() as CheckoutField;
        const control = this.form.get(name);
        if (!control || !(name in FIELD_MESSAGES)) continue;
        control.setErrors({ server: FIELD_MESSAGES[name].invalid }); // بتتمسح أول ما العميل يعدّل الحقل
        control.markAsTouched();
        shown++;
      }
    }

    if (shown) return this.focusFirstInvalid();

    const result = orderError(api?.status ?? 0, api?.message ?? '');
    this.error.set(result);
    if (result.cartChanged) this.cart.refresh(); // عشان السلة تبين المشاكل
  }

  private focusFirstInvalid(): void {
    // بعد ما الصفحة تترسم (كلاس .has-error بيتحط وقتها)
    afterNextRender(
      () => this.host.nativeElement.querySelector<HTMLElement>('.has-error input, .has-error select, .has-error textarea')?.focus(),
      { injector: this.injector },
    );
  }
}
