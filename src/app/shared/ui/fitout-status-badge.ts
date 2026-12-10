import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FitoutStatus } from '../models/fitout';
import { FITOUT_STATUS_LABELS, FITOUT_STATUS_TONE } from '../constants/fitout-status';

/** شارة ملوّنة بحالة طلب التجهيز. */
@Component({
  selector: 'app-fitout-status-badge',
  template: `<span class="badge" [class]="tone()">{{ label() }}</span>`,
  styles: `
    :host { display: inline-block; }
    .badge { display: inline-block; padding: 3px 12px; border-radius: 999px; font-size: 13px; font-weight: 700; line-height: 1.7; }
    .warn { color: var(--warn); background: color-mix(in srgb, var(--warn) 14%, white); }
    .info { color: var(--ink); background: var(--tile-bg); }
    .success { color: var(--white); background: var(--success); }
    .danger { color: var(--danger); background: color-mix(in srgb, var(--danger) 12%, white); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FitoutStatusBadge {
  readonly status = input.required<FitoutStatus>();
  protected readonly label = computed(() => FITOUT_STATUS_LABELS[this.status()]);
  protected readonly tone = computed(() => FITOUT_STATUS_TONE[this.status()]);
}
