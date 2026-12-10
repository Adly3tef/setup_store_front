import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { comebackMessage, couponReasonMessage, referralReasonMessage } from '../../../../core/cart/cart.messages';
import { CartView } from '../../../../core/cart/cart.models';
import { CartService } from '../../../../core/cart/cart.service';
import { OrderTotals } from '../../order-totals/order-totals';
import { STORE_PATHS } from '../../store-paths';
import { SUMMARY_TEXT } from '../cart.config';

/**
 * ملخص الطلب: المجموع، الخصم، الشحن، الإجمالي، الكوبون وزرار إتمام الطلب.
 * الكوبون للمسجّلين بس (الباك بيشترط تسجيل الدخول). الزائر بيشوف رابط تسجيل الدخول بدله.
 */
@Component({
  selector: 'app-order-summary',
  imports: [RouterLink, OrderTotals],
  templateUrl: './order-summary.html',
  styleUrl: './order-summary.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderSummary {
  private readonly cart = inject(CartService);
  private readonly destroyRef = inject(DestroyRef);

  readonly view = input.required<CartView>();
  /** رسوم الشحن بالقرش (من إعدادات الموقع). null لو لسه مجتش */
  readonly shippingFee = input<number | null>(null);

  protected readonly text = SUMMARY_TEXT;
  protected readonly checkoutPath = STORE_PATHS.checkout;
  protected readonly loginPath = STORE_PATHS.login;
  protected readonly loggedIn = inject(AuthService).isLoggedIn;

  protected readonly coupon = computed(() => this.view().coupon);
  protected readonly couponProblem = computed(() => {
    const c = this.coupon();
    return c && !c.valid ? couponReasonMessage(c.reason, c.minOrderValue) : null;
  });

  protected readonly referral = computed(() => this.view().referral ?? null);
  protected readonly referralProblem = computed(() => {
    const r = this.referral();
    return r && !r.valid ? referralReasonMessage(r.reason, r.minOrderValue) : null;
  });
  protected readonly comebackNote = computed(() => {
    const c = this.view().comeback;
    return c ? comebackMessage(c) : null;
  });
  protected readonly referralBusy = signal(false);
  protected readonly referralError = signal<string | null>(null);

  protected applyReferral(event: Event, raw: string, input: HTMLInputElement): void {
    event.preventDefault();
    const code = raw.trim();
    if (!code || this.referralBusy()) return;
    this.referralBusy.set(true);
    this.referralError.set(null);
    this.cart.applyReferral(code).pipe(finalize(() => this.referralBusy.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { input.value = ''; },
      error: (err: Error) => this.referralError.set(err.message),
    });
  }

  protected removeReferral(): void {
    if (this.referralBusy()) return;
    this.referralBusy.set(true);
    this.referralError.set(null);
    this.cart.removeReferral().pipe(finalize(() => this.referralBusy.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      error: (err: Error) => this.referralError.set(err.message),
    });
  }

  /** سبب تعطّل زرار إتمام الطلب */
  protected readonly blockedReason = computed(() => {
    const v = this.view();
    if (v.canCheckout) return null;
    if (this.couponProblem()) return SUMMARY_TEXT.blockedCoupon;
    return this.referralProblem() ? SUMMARY_TEXT.blockedReferral : SUMMARY_TEXT.blockedItems;
  });

  protected readonly couponBusy = signal(false);
  protected readonly couponError = signal<string | null>(null);

  protected applyCoupon(event: Event, raw: string, input: HTMLInputElement): void {
    event.preventDefault();
    const code = raw.trim();
    if (!code || this.couponBusy()) return;

    this.couponBusy.set(true);
    this.couponError.set(null);
    this.cart.applyCoupon(code).pipe(finalize(() => this.couponBusy.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { input.value = ''; },
      error: (err: Error) => this.couponError.set(err.message),
    });
  }

  protected removeCoupon(): void {
    if (this.couponBusy()) return;
    this.couponBusy.set(true);
    this.couponError.set(null);
    this.cart.removeCoupon().pipe(finalize(() => this.couponBusy.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      error: (err: Error) => this.couponError.set(err.message),
    });
  }
}
