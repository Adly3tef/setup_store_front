import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { automaticDiscountLabel } from '../../../core/cart/cart.messages';
import { formatEgp } from '../../../shared/utils/money';

const TEXT = { subtotal: 'المجموع الفرعي', discount: 'الخصم', shipping: 'الشحن', free: 'مجاناً', total: 'الإجمالي', withShipping: '(شامل الشحن)' } as const;

/**
 * أسطر المجموع: فرعي، خصم، شحن، إجمالي. مشترك بين السلة وإتمام الطلب وصفحة نجاح الطلب.
 * الأرقام كلها بالقرش. الإجمالي = فرعي − خصم (كوبون) − خصم تلقائي + شحن (نفس حساب الباك). shipping=null يعني الشحن لسه مش معروف.
 */
@Component({
  selector: 'app-order-totals',
  templateUrl: './order-totals.html',
  styleUrl: './order-totals.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderTotals {
  readonly subtotal = input.required<number>();
  readonly discount = input(0);
  /** الخصم التلقائي (دعوة أو عودة) بالقرش */
  readonly automatic = input<{ kind?: 'referral' | 'comeback'; amount: number } | null>(null);
  readonly shipping = input<number | null>(null);

  protected readonly text = TEXT;
  protected readonly subtotalText = computed(() => formatEgp(this.subtotal()));
  protected readonly discountText = computed(() => formatEgp(this.discount()));
  protected readonly automaticAmount = computed(() => this.automatic()?.amount ?? 0);
  protected readonly automaticText = computed(() => formatEgp(this.automaticAmount()));
  protected readonly automaticLabel = computed(() => automaticDiscountLabel(this.automatic()?.kind));
  protected readonly shippingText = computed(() => {
    const fee = this.shipping();
    return fee === null ? null : fee > 0 ? formatEgp(fee) : TEXT.free;
  });
  protected readonly totalText = computed(() => formatEgp(this.subtotal() - this.discount() - this.automaticAmount() + (this.shipping() ?? 0)));
}
