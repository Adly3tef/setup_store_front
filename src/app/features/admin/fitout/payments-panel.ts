import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { formatDateTime } from '../../../shared/utils/date';
import { formatEgp } from '../../../shared/utils/money';
import { AdminFitoutService } from '../admin-fitout.service';
import { FitoutPayment } from '../admin.models';
import { ActionRunner } from '../shared/action-runner';
import { egpToPiasters } from './fitout-admin.config';

/** دفعات اتفق عليها بالتليفون (سجل يدوي للمتابعة بس). المجموع مينفعش يعدّي السعر المتفق عليه. */
@Component({
  selector: 'adm-payments-panel',
  imports: [ReactiveFormsModule],
  template: `
    <section class="adm-card">
      <h2>الدفعات</h2>
      <dl class="adm-dl">
        <div><dt>السعر المتفق عليه</dt><dd class="adm-num">{{ money(agreedPrice()) }}</dd></div>
        <div><dt>المدفوع</dt><dd class="adm-num">{{ money(paid()) }}</dd></div>
        <div class="adm-total"><dt>المتبقي</dt><dd class="adm-num">{{ money(remaining()) }}</dd></div>
      </dl>

      @if (remaining() > 0) {
        <form class="adm-form" [formGroup]="form" (ngSubmit)="submit()">
          <div class="adm-row">
            <label class="adm-field">
              <span>المبلغ (جنيه)</span>
              <input type="number" min="1" step="any" inputmode="decimal" formControlName="amount" />
            </label>
            <label class="adm-field">
              <span>تاريخ الاستلام</span>
              <input type="date" formControlName="receivedAt" />
            </label>
          </div>
          <label class="adm-field">
            <span>ملاحظة</span>
            <input type="text" maxlength="300" formControlName="note" placeholder="عربون، دفعة تانية..." />
          </label>
          @if (act.error()) { <p class="adm-error" role="alert">{{ act.error() }}</p> }
          <div class="adm-actions">
            <button type="submit" class="adm-btn primary" [disabled]="!!act.busy() || form.invalid">{{ act.busy() ? 'جاري الحفظ...' : 'تسجيل دفعة' }}</button>
          </div>
        </form>
      }

      @if (payments().length) {
        <ol class="adm-timeline">
          @for (p of payments(); track $index) {
            <li>
              <strong class="adm-num">{{ money(p.amount) }}</strong>
              <small>{{ date(p.receivedAt) }}@if (p.by) { · {{ p.by.name }} }</small>
              @if (p.note) { <span>{{ p.note }}</span> }
            </li>
          }
        </ol>
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentsPanel {
  readonly requestId = input.required<string>();
  readonly agreedPrice = input.required<number>();
  readonly payments = input.required<FitoutPayment[]>();
  readonly changed = output<void>();

  private readonly service = inject(AdminFitoutService);
  protected readonly act = new ActionRunner();
  protected readonly money = formatEgp;
  protected readonly date = formatDateTime;

  protected readonly paid = computed(() => this.payments().reduce((sum, p) => sum + p.amount, 0));
  protected readonly remaining = computed(() => Math.max(0, this.agreedPrice() - this.paid()));

  protected readonly form = inject(FormBuilder).nonNullable.group({
    amount: [null as number | null, [Validators.required, Validators.min(0.01)]],
    receivedAt: [''],
    note: ['', Validators.maxLength(300)],
  });

  protected submit(): void {
    const { amount, receivedAt, note } = this.form.getRawValue();
    const piasters = egpToPiasters(amount);
    if (!piasters || piasters < 1) return;
    if (piasters > this.remaining()) {
      this.act.error.set(`المبلغ أكبر من المتبقي (${formatEgp(this.remaining())})`);
      return;
    }
    this.act.run('pay', this.service.addPayment(this.requestId(), { amount: piasters, ...(note.trim() && { note: note.trim() }), ...(receivedAt && { receivedAt }) }), {
      ok: 'تم تسجيل الدفعة', toastError: false,
      done: () => { this.form.reset({ amount: null, receivedAt: '', note: '' }); this.changed.emit(); },
    });
  }
}
