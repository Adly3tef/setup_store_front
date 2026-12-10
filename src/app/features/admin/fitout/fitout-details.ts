import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { Subscription, forkJoin, catchError, map, of } from 'rxjs';
import { ATTACHMENT_KIND_LABELS } from '../../../shared/constants/fitout-labels';
import { FITOUT_STATUS_LABELS } from '../../../shared/constants/fitout-status';
import { FitoutStatusBadge } from '../../../shared/ui/fitout-status-badge';
import { formatBytes } from '../../../shared/utils/bytes';
import { formatDateTime } from '../../../shared/utils/date';
import { localized } from '../../../shared/utils/localized';
import { formatEgp } from '../../../shared/utils/money';
import { formatAnswer } from '../../../shared/utils/sector-answers';
import { ADMIN_PATHS } from '../admin-paths';
import { AdminFitoutService } from '../admin-fitout.service';
import { AdminFitoutRequest, AdminQuotation } from '../admin.models';
import { ActionRunner, apiMessage } from '../shared/action-runner';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { PageHeader } from '../shared/page-header';
import { StateBox } from '../shared/state-box';
import { ContactLogPanel } from './contact-log-panel';
import { CANCELLABLE, PAYABLE, PRODUCTION_NEXT, QUOTABLE, REJECTABLE } from './fitout-admin.config';
import { PaymentsPanel } from './payments-panel';
import { QuotationsPanel } from './quotations-panel';

type View = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; request: AdminFitoutRequest; quotations: AdminQuotation[] };
type Dialog = 'reject' | 'cancel' | 'confirm' | 'complete' | null;

/**
 * تفاصيل طلب تجهيز للأدمن. الكمبوننت ده بيحمّل الطلب وعروضه وبيعرض الإجراءات الرئيسية،
 * والعروض/المكالمات/الدفعات كل واحد في panel مستقل بيبلّغ (changed) فنعمل تحديث هادي من غير وميض.
 */
@Component({
  selector: 'adm-fitout-details',
  imports: [FitoutStatusBadge, PageHeader, StateBox, ConfirmDialog, QuotationsPanel, ContactLogPanel, PaymentsPanel],
  templateUrl: './fitout-details.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FitoutDetails {
  private readonly service = inject(AdminFitoutService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly act = new ActionRunner();

  protected readonly listPath = ADMIN_PATHS.fitout;
  protected readonly statusLabels = FITOUT_STATUS_LABELS;
  protected readonly kindLabels = ATTACHMENT_KIND_LABELS;
  protected readonly label = localized;
  protected readonly money = formatEgp;
  protected readonly date = formatDateTime;
  protected readonly size = formatBytes;

  private readonly id = toSignal(inject(ActivatedRoute).paramMap.pipe(map((p) => p.get('id') ?? '')), { initialValue: '' });
  protected readonly view = signal<View>({ status: 'loading' });
  protected readonly dialog = signal<Dialog>(null);

  private sub?: Subscription;

  constructor() {
    // أول ما الـ id يتحدد (أو يتغيّر) نحمّل من الأول
    effect(() => {
      const id = this.id();
      if (id) untracked(() => this.load(false));
    });
    this.destroyRef.onDestroy(() => this.sub?.unsubscribe());
  }

  protected readonly request = computed(() => {
    const v = this.view();
    return v.status === 'ready' ? v.request : null;
  });
  protected readonly quotations = computed(() => {
    const v = this.view();
    return v.status === 'ready' ? v.quotations : [];
  });

  protected readonly status = computed(() => this.request()?.status);
  protected readonly canReject = computed(() => !!this.status() && REJECTABLE.includes(this.status()!));
  protected readonly canCancel = computed(() => !!this.status() && CANCELLABLE.includes(this.status()!));
  protected readonly quotable = computed(() => !!this.status() && QUOTABLE.includes(this.status()!));
  protected readonly showPayments = computed(() => {
    const r = this.request();
    return !!r && PAYABLE.includes(r.status) && r.agreedPrice != null;
  });
  protected readonly canStartReview = computed(() => this.status() === 'pending_review');
  protected readonly canConfirm = computed(() => this.status() === 'quotation_sent' && this.quotations().some((q) => q.status === 'accepted'));
  protected readonly production = computed(() => {
    const s = this.status();
    return s ? PRODUCTION_NEXT[s] ?? null : null;
  });
  protected readonly contactLog = computed(() => [...(this.request()?.contactLog ?? [])].reverse());
  protected readonly history = computed(() => [...(this.request()?.statusHistory ?? [])].reverse());

  /** إجابات فورم القطاع بأسمائها */
  protected readonly answerRows = computed(() => {
    const r = this.request();
    if (!r?.formSnapshot?.length || !r.sectorAnswers) return [];
    return r.formSnapshot
      .map((f) => ({ label: localized(f.label), value: formatAnswer(f, r.sectorAnswers![f.key]) }))
      .filter((row) => row.value);
  });

  /** silent=true: تحديث من غير ما الصفحة ترجع "جاري التحميل" (بعد أي إجراء) */
  protected load(silent: boolean): void {
    const id = this.id();
    if (!id) return;
    this.sub?.unsubscribe();
    if (!silent) this.view.set({ status: 'loading' });
    this.sub = forkJoin({
      request: this.service.byId(id),
      // لو العروض فشلت الصفحة تكمّل بقايمة فاضية
      quotations: this.service.quotations(id).pipe(catchError(() => of<AdminQuotation[]>([]))),
    }).subscribe({
      next: ({ request, quotations }) => this.view.set({ status: 'ready', request, quotations }),
      error: (err: unknown) => {
        if (!silent || this.view().status !== 'ready') this.view.set({ status: 'error', message: apiMessage(err, 'الطلب مش موجود أو حصلت مشكلة.') });
      },
    });
  }

  protected refresh(): void { this.load(true); }

  protected openDialog(d: Dialog): void { this.act.clearError(); this.dialog.set(d); }
  protected closeDialog(): void { this.dialog.set(null); }

  protected startReview(): void {
    const r = this.request();
    if (r) this.act.run('review', this.service.startReview(r._id), { ok: 'بدأت دراسة الطلب', done: () => this.refresh() });
  }

  protected produce(): void {
    const r = this.request();
    const next = this.production();
    if (!r || !next) return;
    if (next.to === 'completed') return this.openDialog('complete');
    this.act.run('production', this.service.advanceProduction(r._id, next.to), { ok: 'تم تحديث مرحلة التنفيذ', done: () => this.refresh() });
  }

  /** تنفيذ تأكيد الـ dialog المفتوح */
  protected confirmDialog(reason: string): void {
    const r = this.request();
    const d = this.dialog();
    if (!r || !d) return;
    const run = (key: string, req$: ReturnType<AdminFitoutService['confirm']> | ReturnType<AdminFitoutService['reject']>, ok: string) =>
      this.act.run(key, req$, { ok, toastError: false, done: () => { this.closeDialog(); this.refresh(); } });
    switch (d) {
      case 'reject': return run('reject', this.service.reject(r._id, reason), 'تم رفض الطلب');
      case 'cancel': return run('cancel', this.service.cancel(r._id, reason || undefined), 'تم إلغاء الطلب');
      case 'confirm': return run('confirm', this.service.confirm(r._id), 'تم تأكيد الحجز');
      case 'complete': return run('complete', this.service.advanceProduction(r._id, 'completed'), 'تم إكمال المشروع');
    }
  }
}
