import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { formatDate, formatDateTime } from '../../../shared/utils/date';
import { formatEgp } from '../../../shared/utils/money';
import { AdminFitoutService } from '../admin-fitout.service';
import { AdminQuotation } from '../admin.models';
import { ActionRunner } from '../shared/action-runner';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { QUOTATION_STATUS_LABELS, QUOTATION_STATUS_TONE, egpToPiasters } from './fitout-admin.config';

type DialogKind = 'send' | 'accept' | 'reject' | 'withdraw' | 'delete';

interface DialogConfig { title: string; message: string; label: string; tone: 'primary' | 'danger'; reason?: string; reasonRequired?: boolean }

const DIALOGS: Record<DialogKind, DialogConfig> = {
  send: { title: 'إرسال عرض السعر', message: 'العميل هيشوف العرض ده في حسابه من اللحظة دي، وأي عرض مُرسل قبله هيتلغي. مينفعش تعدّل العرض بعد الإرسال.', label: 'إرسال العرض', tone: 'primary' },
  accept: { title: 'تسجيل موافقة العميل', message: 'سجّل ده بس بعد ما العميل يوافق بالتليفون. بعدها تقدر تأكد الحجز.', label: 'العميل وافق', tone: 'primary' },
  reject: { title: 'العميل رفض العرض', message: 'الطلب هيرجع لحالة "جاري الدراسة" وتقدر تبعت عرض جديد.', label: 'تسجيل الرفض', tone: 'danger', reason: 'سبب الرفض', reasonRequired: true },
  withdraw: { title: 'سحب العرض', message: 'العرض هيتسحب والطلب هيرجع لحالة "جاري الدراسة".', label: 'سحب العرض', tone: 'danger', reason: 'سبب السحب (اختياري)' },
  delete: { title: 'حذف المسودة', message: 'المسودة هتتحذف نهائياً.', label: 'حذف', tone: 'danger' },
};

/** عروض الأسعار للطلب: مسودة جديدة/تعديل، إرسال، تسجيل موافقة/رفض العميل، سحب. */
@Component({
  selector: 'adm-quotations-panel',
  imports: [ReactiveFormsModule, ConfirmDialog],
  templateUrl: './quotations-panel.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuotationsPanel {
  readonly requestId = input.required<string>();
  readonly quotations = input.required<AdminQuotation[]>();
  /** هل الطلب لسه ينفع ياخد عروض (قبل التأكيد) */
  readonly open = input.required<boolean>();
  readonly changed = output<void>();

  private readonly service = inject(AdminFitoutService);
  protected readonly act = new ActionRunner();
  protected readonly money = formatEgp;
  protected readonly date = formatDateTime;
  protected readonly day = formatDate;
  protected readonly statusLabels = QUOTATION_STATUS_LABELS;
  protected readonly tones = QUOTATION_STATUS_TONE;

  protected readonly draft = computed(() => this.quotations().find((q) => q.status === 'draft') ?? null);
  protected readonly hasAccepted = computed(() => this.quotations().some((q) => q.status === 'accepted'));
  /** نموذج: null = مقفول، 'new' = عرض جديد، أو id المسودة اللي بتتعدّل */
  protected readonly editing = signal<'new' | string | null>(null);
  protected readonly canCreate = computed(() => this.open() && !this.draft() && !this.hasAccepted());

  protected readonly pending = signal<{ kind: DialogKind; q: AdminQuotation } | null>(null);
  protected readonly dialog = computed(() => {
    const p = this.pending();
    return p ? DIALOGS[p.kind] : null;
  });

  protected readonly form = inject(FormBuilder).nonNullable.group({
    price: [null as number | null, [Validators.required, Validators.min(0.01)]],
    estimatedDurationDays: [null as number | null, [Validators.required, Validators.min(1), Validators.max(1000)]],
    validityDays: [14, [Validators.required, Validators.min(1), Validators.max(90)]],
    scopeOfWork: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(3000)]],
    customerNotes: ['', Validators.maxLength(1000)],
    internalNote: ['', Validators.maxLength(1000)],
  });

  protected status(q: AdminQuotation): string { return q.effectiveStatus ?? q.status; }

  protected startNew(): void {
    this.act.clearError();
    this.form.reset({ price: null, estimatedDurationDays: null, validityDays: 14, scopeOfWork: '', customerNotes: '', internalNote: '' });
    this.editing.set('new');
  }

  protected startEdit(q: AdminQuotation): void {
    this.act.clearError();
    this.form.reset({
      price: q.price / 100, estimatedDurationDays: q.estimatedDurationDays, validityDays: q.validityDays ?? 14,
      scopeOfWork: q.scopeOfWork, customerNotes: q.customerNotes ?? '', internalNote: q.internalNote ?? '',
    });
    this.editing.set(q._id);
  }

  protected cancelEdit(): void { this.editing.set(null); }

  protected save(): void {
    if (this.form.invalid) return this.form.markAllAsTouched();
    const v = this.form.getRawValue();
    const payload = {
      price: egpToPiasters(v.price),
      estimatedDurationDays: Number(v.estimatedDurationDays),
      validityDays: Number(v.validityDays),
      scopeOfWork: v.scopeOfWork.trim(),
      customerNotes: v.customerNotes.trim(),
      internalNote: v.internalNote.trim(),
    };
    const target = this.editing();
    if (!target) return;
    const request$ = target === 'new'
      ? this.service.createQuotation(this.requestId(), payload)
      : this.service.updateQuotation(target, payload);
    this.act.run('save', request$, {
      ok: target === 'new' ? 'تم حفظ المسودة' : 'تم تعديل المسودة', toastError: false,
      done: () => { this.editing.set(null); this.changed.emit(); },
    });
  }

  protected upload(q: AdminQuotation, e: Event): void {
    const input = e.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length) return;
    if (files.some((f) => f.size > 5 * 1024 * 1024)) { this.act.error.set('الصورة أكبر من 5 ميجا'); return; }
    this.act.run('img-' + q._id, this.service.addQuotationImages(q._id, files), { ok: 'تم رفع الصورة', toastError: true, done: () => this.changed.emit() });
  }

  protected removeImage(q: AdminQuotation, imageId: string): void {
    this.act.run('imgdel-' + imageId, this.service.removeQuotationImage(q._id, imageId), { ok: 'تم حذف الصورة', toastError: true, done: () => this.changed.emit() });
  }

  protected ask(kind: DialogKind, q: AdminQuotation): void { this.act.clearError(); this.pending.set({ kind, q }); }
  protected closeDialog(): void { this.pending.set(null); }

  protected confirm(reason: string): void {
    const p = this.pending();
    if (!p) return;
    const id = p.q._id;
    const request$ = {
      send: () => this.service.sendQuotation(id),
      accept: () => this.service.acceptQuotation(id),
      reject: () => this.service.rejectQuotation(id, reason),
      withdraw: () => this.service.withdrawQuotation(id, reason || undefined),
      delete: () => this.service.deleteQuotation(id),
    }[p.kind]();
    const ok = { send: 'تم إرسال العرض للعميل', accept: 'تم تسجيل موافقة العميل', reject: 'تم تسجيل رفض العميل', withdraw: 'تم سحب العرض', delete: 'تم حذف المسودة' }[p.kind];
    this.act.run(p.kind, request$, { ok, toastError: false, done: () => { this.closeDialog(); this.changed.emit(); } });
  }
}
