import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BehaviorSubject, Observable, catchError, combineLatest, distinctUntilChanged, finalize, forkJoin, map, of, startWith, switchMap, tap } from 'rxjs';
import { parseApiError } from '../../../../core/api/api-error';
import { STORE_NAME } from '../../../../core/config/store';
import { FitoutRequest, Quotation } from '../../../../shared/models/fitout';
import { SectorAnswer } from '../../../../shared/models/fitout';
import { SectorFormField } from '../../../../shared/models/sector';
import { formatDate, formatDateTime } from '../../../../shared/utils/date';
import { localized } from '../../../../shared/utils/localized';
import { formatEgp } from '../../../../shared/utils/money';
import { ATTACHMENT_KIND_LABELS } from '../../../../shared/constants/fitout-labels';
import { formatAnswer } from '../../../../shared/utils/sector-answers';
import { formatBytes } from '../../../../shared/utils/bytes';
import { FITOUT_CUSTOMER_CANCELLABLE, FITOUT_STATUS_LABELS, FITOUT_STEPS, QUOTATION_LABELS } from '../../../../shared/constants/fitout-status';
import { FitoutStatusBadge } from '../../../../shared/ui/fitout-status-badge';
import { FitoutService } from '../../fitout/fitout.service';
import { STORE_PATHS } from '../../store-paths';
import { ACCOUNT_ERRORS, CANCEL_REASON_MAX } from '../account.messages';

type State =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'error' }
  | { status: 'ready'; request: FitoutRequest; quotations: Quotation[] };

const TEXT = {
  back: 'طلبات التجهيز',
  sent: 'تم إرسال طلبك بنجاح! فريقنا هيراجعه ويتواصل معاك قريب.',
  reference: 'رقم الطلب',
  submittedAt: 'تاريخ الإرسال',
  project: 'المشروع',
  attachments: 'المرفقات',
  contact: 'بيانات التواصل',
  quotations: 'عروض الأسعار',
  noQuotations: 'لسه مفيش عروض أسعار. هنبعتلك عرض بعد دراسة الطلب.',
  quotationHint: 'للموافقة على عرض السعر أو أي استفسار، تواصل معانا بالتليفون.',
  contactUs: 'تواصل معنا',
  price: 'السعر',
  duration: 'مدة التنفيذ',
  days: (n: number) => (n === 1 ? 'يوم' : n === 2 ? 'يومين' : n <= 10 ? `${n} أيام` : `${n} يوم`),
  validUntil: 'ساري لحد',
  scope: 'نطاق العمل',
  notes: 'ملاحظات',
  agreedTitle: 'تفاصيل الاتفاق',
  agreedPrice: 'السعر المتفق عليه',
  confirmedAt: 'تاريخ التأكيد',
  rejected: 'للأسف مقدرناش ننفّذ الطلب ده.',
  cancelledOn: (d: string) => `اتلغى الطلب بتاريخ ${d}`,
  reason: 'السبب',
  cancel: 'إلغاء الطلب',
  cancelConfirm: 'متأكد إنك عايز تلغي الطلب؟',
  cancelReason: 'سبب الإلغاء (اختياري)',
  cancelYes: 'أيوه، إلغاء الطلب',
  cancelNo: 'لا، رجوع',
  cancelling: 'جاري الإلغاء...',
  cantCancel: 'بعد تأكيد المشروع مينفعش الإلغاء من هنا، تواصل معانا.',
  notFound: 'مقدرناش نلاقي الطلب ده.',
  error: 'حصلت مشكلة في تحميل الطلب.',
  retry: 'إعادة المحاولة',
  yes: 'نعم',
  no: 'لا',
} as const;

/** تفاصيل طلب تجهيز (بعد الإرسال): الحالة، عروض الأسعار، بيانات المشروع وإجابات القطاع، المرفقات، والإلغاء. المسودة بتتحوّل للفورم. */
@Component({
  selector: 'app-fitout-details',
  imports: [RouterLink, ReactiveFormsModule, FitoutStatusBadge],
  templateUrl: './fitout-details.html',
  styleUrl: './fitout-details.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FitoutDetails {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fitout = inject(FitoutService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly title = inject(Title);

  protected readonly text = TEXT;
  protected readonly listPath = STORE_PATHS.accountFitout;
  protected readonly contactPath = STORE_PATHS.contact;
  protected readonly money = formatEgp;
  protected readonly dateTime = formatDateTime;
  protected readonly date = formatDate;
  protected readonly label = localized;
  protected readonly quotationLabels = QUOTATION_LABELS;
  protected readonly kindLabels = ATTACHMENT_KIND_LABELS;
  protected readonly size = formatBytes;
  protected readonly maxReason = CANCEL_REASON_MAX;
  protected readonly justSent = this.route.snapshot.queryParamMap.get('sent') === '1';

  private readonly reload$ = new BehaviorSubject<void>(undefined);
  /** الطلب بعد الإلغاء (رد الباك) بيحل محل اللي اتحمّل */
  private readonly updated = signal<FitoutRequest | null>(null);
  protected readonly confirming = signal(false);
  protected readonly cancelling = signal(false);
  protected readonly approveFor = signal<string | null>(null);
  protected readonly approving = signal(false);
  protected readonly approveError = signal<string | null>(null);
  protected readonly cancelError = signal<string | null>(null);
  protected readonly reason = new FormControl('', { nonNullable: true, validators: [Validators.maxLength(CANCEL_REASON_MAX)] });

  protected readonly state = toSignal<State, State>(
    combineLatest([
      this.route.paramMap.pipe(map((p) => p.get('id') ?? ''), distinctUntilChanged(), tap(() => { this.confirming.set(false); this.cancelError.set(null); })),
      this.reload$,
    ]).pipe(switchMap(([id]) => { this.updated.set(null); return this.load(id); })),
    { initialValue: { status: 'loading' } },
  );

  protected readonly request = computed<FitoutRequest | null>(() => {
    const s = this.state();
    return this.updated() ?? (s.status === 'ready' ? s.request : null);
  });
  protected readonly quotations = computed(() => {
    const s = this.state();
    return s.status === 'ready' ? s.quotations : [];
  });

  protected readonly steps = computed(() => {
    const status = this.request()?.status;
    const current = status ? FITOUT_STEPS.indexOf(status) : -1;
    return FITOUT_STEPS.map((step, i) => ({ step, label: FITOUT_STATUS_LABELS[step], done: i < current || (status === 'completed' && i === current), current: i === current && status !== 'completed' }));
  });
  protected readonly canCancel = computed(() => {
    const status = this.request()?.status;
    return !!status && FITOUT_CUSTOMER_CANCELLABLE.includes(status);
  });
  protected readonly showSteps = computed(() => {
    const status = this.request()?.status;
    return !!status && status !== 'rejected' && status !== 'cancelled';
  });
  protected readonly agreed = computed(() => {
    const r = this.request();
    return !!r && r.agreedPrice != null && ['confirmed', 'in_production', 'ready', 'completed'].includes(r.status);
  });

  /** إجابات فورم القطاع بأسمائها (من formSnapshot اللي اتحفظ وقت الإرسال) */
  protected readonly answerRows = computed(() => {
    const r = this.request();
    if (!r?.formSnapshot?.length || !r.sectorAnswers) return [];
    return r.formSnapshot
      .map((f) => ({ label: localized(f.label), value: formatAnswer(f, r.sectorAnswers![f.key]) }))
      .filter((row) => row.value);
  });

  protected approve(quotationId: string): void {
    const request = this.request();
    if (!request || this.approving()) return;
    this.approving.set(true);
    this.approveError.set(null);
    this.fitout.approveQuotation(request._id, quotationId).pipe(
      finalize(() => this.approving.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: () => { this.approveFor.set(null); this.reload$.next(); },
      error: (err: unknown) => {
        const status = parseApiError(err)?.status ?? 0;
        this.approveError.set(status === 0 ? ACCOUNT_ERRORS.offline : status === 409 ? 'العرض اتغيّر أو انتهت صلاحيته. هنحدّث الصفحة.' : ACCOUNT_ERRORS.unknown);
        if (status === 409) this.reload$.next();
      },
    });
  }

  protected retry(): void { this.reload$.next(); }
  protected askCancel(): void { this.cancelError.set(null); this.confirming.set(true); }
  protected dismissCancel(): void { this.confirming.set(false); this.cancelError.set(null); }

  protected confirmCancel(): void {
    const request = this.request();
    if (!request || this.cancelling()) return;
    if (this.reason.invalid) return this.reason.markAsTouched();

    this.cancelling.set(true);
    this.cancelError.set(null);
    this.fitout.cancel(request._id, this.reason.value.trim() || undefined).pipe(
      finalize(() => this.cancelling.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (cancelled) => {
        // رد الإلغاء ممكن ميرجّعش كل الحقول، فنكمّل على الطلب المحمّل ونحدّث الحالة
        this.updated.set({ ...request, ...cancelled });
        this.confirming.set(false);
      },
      error: (err: unknown) => {
        const api = parseApiError(err);
        this.cancelError.set(this.cancelMessage(api?.status ?? 0));
        if (api?.status === 409) this.reload$.next(); // الحالة اتغيّرت: نحدّثها عشان الزرار يختفي
      },
    });
  }

  private cancelMessage(status: number): string {
    if (status === 0) return ACCOUNT_ERRORS.offline;
    if (status === 429) return ACCOUNT_ERRORS.tooMany;
    if (status === 404) return TEXT.notFound;
    if (status === 409) return 'مينفعش تلغي الطلب في حالته الحالية. تواصل معانا.';
    return ACCOUNT_ERRORS.unknown;
  }

  private load(id: string): Observable<State> {
    return this.fitout.get(id).pipe(
      switchMap((request): Observable<State> => {
        if (request.status === 'draft') {
          void this.router.navigate([STORE_PATHS.fitoutRequest, request._id], { replaceUrl: true });
          return of<State>({ status: 'loading' });
        }
        // لو عروض الأسعار فشلت نكمّل بقايمة فاضية بدل ما الصفحة كلها تفشل
        return forkJoin({ request: of(request), quotations: this.fitout.quotations(id).pipe(catchError(() => of<Quotation[]>([]))) }).pipe(
          tap(() => this.title.setTitle(`${request.referenceNumber ?? TEXT.back} | ${STORE_NAME}`)),
          map(({ request: r, quotations }): State => ({ status: 'ready', request: r, quotations })),
        );
      }),
      catchError((err: unknown) => of<State>({ status: err instanceof HttpErrorResponse && (err.status === 404 || err.status === 400) ? 'notFound' : 'error' })),
      startWith<State>({ status: 'loading' }),
    );
  }
}
