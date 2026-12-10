import { ImgPipe } from '../../../../shared/pipes/img.pipe';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartItem } from '../../../../core/cart/cart.models';
import { localized } from '../../../../shared/utils/localized';
import { formatEgp } from '../../../../shared/utils/money';
import { QuantityStepper } from '../../quantity-stepper/quantity-stepper';
import { STORE_PATHS } from '../../store-paths';
import { CART_TEXT, issueMessage } from '../cart.config';

/** سطر واحد في السلة: صورة، اسم، سعر، كمية، إجمالي، حذف، ورسالة لو فيه مشكلة. الأب هو اللي بينفّذ التعديل. */
@Component({
  selector: 'app-cart-item',
  imports: [ImgPipe, RouterLink, QuantityStepper],
  templateUrl: './cart-item.html',
  styleUrl: './cart-item.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartItemRow {
  readonly item = input.required<CartItem>();
  /** في طلب شغّال على السطر ده: الأزرار بتتعطّل */
  readonly busy = input(false);

  readonly quantityChange = output<number>();
  readonly remove = output<void>();

  protected readonly text = CART_TEXT;
  protected readonly link = computed(() => [STORE_PATHS.product, this.item().slug]);
  protected readonly name = computed(() => localized(this.item().name));
  protected readonly unitPrice = computed(() => formatEgp(this.item().unitPrice));
  protected readonly oldPrice = computed(() => (this.item().originalPrice > this.item().unitPrice ? formatEgp(this.item().originalPrice) : null));
  protected readonly lineTotal = computed(() => (this.item().available ? formatEgp(this.item().lineTotal) : '—'));
  protected readonly problem = computed(() => {
    const { issue, maxAllowed } = this.item();
    return issue ? issueMessage(issue, maxAllowed) : null;
  });
  /** لو الكمية أكبر من المتاح (ولسه فيه متاح) نعرض زرار يضبطها */
  protected readonly canFix = computed(() => this.item().issue === 'quantity_exceeds_limit' && this.item().maxAllowed >= 1);
  /** الحد الأقصى للستيبر: لو السطر مش متاح بنسيبه على الكمية الحالية */
  protected readonly maxQty = computed(() => Math.max(1, this.item().maxAllowed));
}
