import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { formatDateTime } from '../../../shared/utils/date';
import { AdminFitoutService } from '../admin-fitout.service';
import { ContactLogEntry, ContactOutcome } from '../admin.models';
import { ActionRunner } from '../shared/action-runner';
import { OUTCOMES, OUTCOME_LABELS } from './fitout-admin.config';

/** سجل مكالمات الأدمن مع العميل (داخلي، العميل مبيشوفوش) + إضافة ملاحظة. */
@Component({
  selector: 'adm-contact-log-panel',
  imports: [ReactiveFormsModule],
  template: `
    <section class="adm-card">
      <h2>سجل المكالمات والملاحظات</h2>
      <form class="adm-form" [formGroup]="form" (ngSubmit)="submit()">
        <label class="adm-field">
          <span>ملاحظة المكالمة</span>
          <textarea rows="2" maxlength="1000" formControlName="note" placeholder="اتصلت بالعميل واتفقنا على..."></textarea>
        </label>
        <div class="adm-row">
          <label class="adm-field">
            <span>النتيجة</span>
            <select formControlName="outcome">
              <option value="">— بدون —</option>
              @for (o of outcomes; track o.value) { <option [value]="o.value">{{ o.label }}</option> }
            </select>
          </label>
        </div>
        @if (act.error()) { <p class="adm-error" role="alert">{{ act.error() }}</p> }
        <div class="adm-actions">
          <button type="submit" class="adm-btn primary" [disabled]="!!act.busy() || form.invalid">{{ act.busy() ? 'جاري الحفظ...' : 'إضافة الملاحظة' }}</button>
        </div>
      </form>

      @if (entries().length) {
        <ol class="adm-timeline">
          @for (e of entries(); track e._id) {
            <li>
              <strong>{{ e.note }}</strong>
              <small>{{ date(e.at) }}@if (e.by) { · {{ e.by.name }} }@if (e.outcome) { · {{ outcomeLabels[e.outcome] }} }</small>
            </li>
          }
        </ol>
      } @else { <p class="adm-muted">مفيش ملاحظات لسه.</p> }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactLogPanel {
  readonly requestId = input.required<string>();
  /** الأحدث أولاً */
  readonly entries = input.required<ContactLogEntry[]>();
  readonly changed = output<void>();

  private readonly service = inject(AdminFitoutService);
  protected readonly act = new ActionRunner();
  protected readonly outcomes = OUTCOMES;
  protected readonly outcomeLabels = OUTCOME_LABELS;
  protected readonly date = formatDateTime;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    note: ['', [Validators.required, Validators.maxLength(1000)]],
    outcome: [''],
  });

  protected submit(): void {
    const { note, outcome } = this.form.getRawValue();
    if (!note.trim()) return;
    this.act.run('note', this.service.addContactNote(this.requestId(), note.trim(), (outcome || undefined) as ContactOutcome | undefined), {
      ok: 'تمت إضافة الملاحظة', toastError: false,
      done: () => { this.form.reset({ note: '', outcome: '' }); this.changed.emit(); },
    });
  }
}
