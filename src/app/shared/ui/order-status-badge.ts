import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { OrderStatus } from '../models/order';
import { ORDER_STATUS_LABELS, ORDER_STATUS_TONE } from '../constants/order-status';

/** شارة ملوّنة بحالة الطلب (قيد المراجعة، تم التسليم، ملغي...). */
@Component({
  selector: 'app-order-status-badge',
  template: `<span class="badge" [class]="tone()">{{ label() }}</span>`,
  styles: `
    :host { display: inline-block; }
    .badge { display: inline-block; padding: 3px 12px; border-radius: 999px; font-size: 13px; font-weight: 700; line-height: 1.7; }
    .warn { color: var(--warn); background: color-mix(in srgb, var(--warn) 14%, white); }
    .info { color: var(--green); background: var(--green-soft); }
    .success { color: var(--white); background: var(--success); }
    .danger { color: var(--danger); background: color-mix(in srgb, var(--danger) 12%, white); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderStatusBadge {
  readonly status = input.required<OrderStatus>();
  protected readonly label = computed(() => ORDER_STATUS_LABELS[this.status()]);
  protected readonly tone = computed(() => ORDER_STATUS_TONE[this.status()]);
}
