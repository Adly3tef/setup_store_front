import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, Injector, afterNextRender, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormArray, FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, finalize, map, of, startWith, switchMap, tap } from 'rxjs';
import { ApiFieldError, parseApiError } from '../../../../core/api/api-error';
import { STORE_NAME } from '../../../../core/config/store';
import { FitoutAttachment, FitoutRequest } from '../../../../shared/models/fitout';
import { SectorFormField, SectorWithForm } from '../../../../shared/models/sector';
import { GOVERNORATES } from '../../../../shared/constants/governorates';
import { localized } from '../../../../shared/utils/localized';
import { STORE_PATHS } from '../../store-paths';
import { FitoutDraftPayload, FitoutService } from '../fitout.service';
import { AttachmentsPanel } from './attachments-panel/attachments-panel';
import { FORM_ERRORS, FORM_TEXT, translateFieldError } from './request-form.messages';

type LoadState =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'error' }
  | { status: 'sectorGone' }
  | { status: 'ready'; request: FitoutRequest; sector: SectorWithForm };

const text = (max: number, min = 0): ValidatorFn[] => [Validators.maxLength(max), ...(min ? [Validators.minLength(min)] : [])];
const integerOk: ValidatorFn = (c) => (c.value == null || c.value === '' || Number.isInteger(Number(c.value)) ? null : { integer: true });

const clean = (v: string | null | undefined): string | null => (v ?? '').trim() || null;
const compact = <T extends Record<string, string | null | undefined>>(o: T): Record<string, string> =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, clean(v)]).filter(([, v]) => v)) as Record<string, string>;
const isEmpty = (v: unknown): boolean => v == null || v === '' || (Array.isArray(v) && v.length === 0);

/**
 * فورم طلب التجهيز (مسودة): /fitout/request/:id.
 * - الحقول الثابتة (مشروع/موقع/مساحة/أصناف/تفضيلات/تواصل) + حقول القطاع الديناميكية (من GET /sectors/:slug).
 * - "حفظ المسودة" بيعمل PATCH، و"إرسال الطلب" بيحفظ وبعدها POST /submit. الباك بيتحقق من الاتنين.
 * - أي أخطاء راجعة من الباك بتتحط تحت الحقل المناسب بالعربي.
 */
@Component({
  selector: 'app-request-form',
  imports: [ReactiveFormsModule, RouterLink, AttachmentsPanel],
  templateUrl: './request-form.html',
  styleUrl: './request-form.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestForm {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fitout = inject(FitoutService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly title = inject(Title);

  protected readonly text = FORM_TEXT;
  protected readonly label = localized;
  protected readonly governorates = GOVERNORATES;
  protected readonly listPath = STORE_PATHS.accountFitout;
  protected readonly maxReason = 300;

  protected readonly id = this.route.snapshot.paramMap.get('id') ?? '';

  // ===== الفورم =====
  protected readonly answers = new FormGroup<Record<string, AbstractControl>>({});
  protected readonly form = new FormGroup({
    location: new FormGroup({
      governorate: new FormControl('', { nonNullable: true }),
      city: new FormControl('', { nonNullable: true, validators: text(50, 2) }),
      address: new FormControl('', { nonNullable: true, validators: text(200) }),
    }),
    expectedBudget: new FormControl<number | null>(null, [Validators.min(0), Validators.max(10000000), integerOk]),
    notes: new FormControl('', { nonNullable: true, validators: text(2000) }),
    sectorAnswers: this.answers,
  });

  // ===== الحالة =====
  protected readonly state = signal<LoadState>({ status: 'loading' });
  protected readonly fields = signal<SectorFormField[]>([]);
  protected readonly attachments = signal<FitoutAttachment[]>([]);
  protected readonly sectorName = signal('');

  protected readonly saving = signal(false);
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly savedNote = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly contact = signal<{ name?: string; phone?: string; email?: string }>({});
  protected readonly generalErrors = signal<string[]>([]);
  protected readonly confirmingDelete = signal(false);
  protected readonly deleting = signal(false);
  protected readonly busy = computed(() => this.saving() || this.submitting() || this.deleting());

  constructor() {
    this.load().pipe(takeUntilDestroyed()).subscribe((s) => this.state.set(s));
  }

  protected retry(): void {
    this.state.set({ status: 'loading' });
    this.load().pipe(takeUntilDestroyed(this.destroyRef)).subscribe((s) => this.state.set(s));
  }

  // ===== مساعدات القالب =====
  protected ctrl(key: string): FormControl<unknown> { return this.answers.get(key) as FormControl<unknown>; }
  protected bad(c: AbstractControl | null): boolean { return !!c && c.invalid && (c.touched || this.submitted()); }

  protected msg(c: AbstractControl | null): string {
    const e = c?.errors;
    if (!e) return '';
    if (typeof e['server'] === 'string') return e['server'];
    if (e['required']) return FORM_TEXT.required;
    if (e['minlength']) return `لازم ${e['minlength'].requiredLength} حروف على الأقل`;
    if (e['maxlength']) return `الحد الأقصى ${e['maxlength'].requiredLength} حرف`;
    if (e['min']) return `القيمة لازم تكون ${e['min'].min} أو أكتر`;
    if (e['max']) return `القيمة لازم تكون ${e['max'].max} أو أقل`;
    if (e['integer']) return 'لازم رقم صحيح';
    if (e['phone']) return 'رقم موبايل مصري غير صحيح (01XXXXXXXXX)';
    if (e['email']) return 'الإيميل مش صحيح';
    if (e['pattern']) return 'القيمة غير صحيحة';
    return 'القيمة غير صحيحة';
  }

  protected isChecked(key: string, value: string): boolean { return ((this.ctrl(key).value as string[]) ?? []).includes(value); }

  protected toggle(key: string, value: string, on: boolean): void {
    const c = this.ctrl(key);
    const current = (c.value as string[]) ?? [];
    c.setValue(on ? [...current.filter((v) => v !== value), value] : current.filter((v) => v !== value));
    c.markAsDirty();
    c.markAsTouched();
  }

  protected setBool(key: string, on: boolean): void {
    const c = this.ctrl(key);
    c.setValue(on);
    c.markAsDirty();
  }

  // ===== حفظ وإرسال =====
  protected save(): void {
    if (this.busy()) return;
    this.reset();
    if (this.form.invalid) return this.showInvalid();

    this.saving.set(true);
    this.fitout.save(this.id, this.payload()).pipe(finalize(() => this.saving.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.savedNote.set(true),
      error: (err: unknown) => this.fail(err),
    });
  }

  protected submit(): void {
    if (this.busy()) return;
    this.reset();
    this.submitted.set(true);

    const missing = this.markMissing();
    if (this.form.invalid || missing) return this.showInvalid();

    this.submitting.set(true);
    this.fitout.save(this.id, this.payload()).pipe(
      switchMap(() => this.fitout.submit(this.id)),
      finalize(() => this.submitting.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (sent) => void this.router.navigate([STORE_PATHS.accountFitout, sent._id], { queryParams: { sent: 1 }, replaceUrl: true }),
      error: (err: unknown) => this.fail(err),
    });
  }

  protected askDelete(): void { this.confirmingDelete.set(true); }
  protected cancelDelete(): void { this.confirmingDelete.set(false); }

  protected confirmDelete(): void {
    if (this.busy()) return;
    this.deleting.set(true);
    this.fitout.removeDraft(this.id).pipe(finalize(() => this.deleting.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => void this.router.navigate([STORE_PATHS.accountFitout], { replaceUrl: true }),
      error: (err: unknown) => { this.confirmingDelete.set(false); this.fail(err); },
    });
  }

  // ===== تحميل =====
  private load(): Observable<LoadState> {
    return this.fitout.get(this.id).pipe(
      switchMap((request): Observable<LoadState> => {
        if (request.status !== 'draft') {
          void this.router.navigate([STORE_PATHS.accountFitout, request._id], { replaceUrl: true });
          return of<LoadState>({ status: 'loading' });
        }
        const slug = request.sectorSnapshot?.slug;
        if (!slug) return of<LoadState>({ status: 'sectorGone' });
        return this.fitout.sector(slug).pipe(
          tap((sector) => this.fill(request, sector)),
          map((sector): LoadState => ({ status: 'ready', request, sector })),
          catchError((err: unknown) => of<LoadState>({ status: err instanceof HttpErrorResponse && err.status === 404 ? 'sectorGone' : 'error' })),
        );
      }),
      catchError((err: unknown) => of<LoadState>({ status: err instanceof HttpErrorResponse && (err.status === 404 || err.status === 400) ? 'notFound' : 'error' })),
      startWith<LoadState>({ status: 'loading' }),
    );
  }

  /** بيملا الفورم ببيانات المسودة وبيبني حقول القطاع */
  private fill(request: FitoutRequest, sector: SectorWithForm): void {
    this.title.setTitle(`${FORM_TEXT.title} | ${STORE_NAME}`);
    this.sectorName.set(localized(sector.name));
    this.fields.set(sector.formFields);
    this.attachments.set(request.attachments ?? []);

    for (const key of Object.keys(this.answers.controls)) this.answers.removeControl(key);
    for (const field of sector.formFields) this.answers.addControl(field.key, this.answerControl(field));

    this.contact.set(request.contact ?? {});

    this.form.patchValue({
      location: { governorate: request.location?.governorate ?? '', city: request.location?.city ?? '', address: request.location?.address ?? '' },
      expectedBudget: request.expectedBudget != null ? Math.round(request.expectedBudget / 100) : null,
      notes: request.notes ?? '',
    });
    for (const [key, value] of Object.entries(request.sectorAnswers ?? {})) this.answers.get(key)?.setValue(value);
  }

  private answerControl(field: SectorFormField): FormControl<unknown> {
    const v: ValidatorFn[] = [];
    switch (field.fieldType) {
      case 'text': v.push(Validators.maxLength(field.maxLength ?? 500)); break;
      case 'textarea': v.push(Validators.maxLength(field.maxLength ?? 2000)); break;
      case 'number':
        if (field.min != null) v.push(Validators.min(field.min));
        if (field.max != null) v.push(Validators.max(field.max));
        if (field.isInteger) v.push(integerOk);
        break;
      case 'date': v.push(Validators.pattern(/^\d{4}-\d{2}-\d{2}$/)); break;
    }
    const initial = field.fieldType === 'multiselect' ? [] : field.fieldType === 'boolean' ? false : field.fieldType === 'number' ? null : '';
    return new FormControl<unknown>(initial, v);
  }

  // ===== الإرسال للباك =====
  /** البيانات زي ما PATCH بيقبلها: الفاضي بيتبعت null (يمسح) أو بيتشال من الكائنات */
  private payload(): FitoutDraftPayload {
    const v = this.form.getRawValue();
    const answers: Record<string, unknown> = {};
    for (const field of this.fields()) {
      const c = this.answers.get(field.key);
      if (!c || isEmpty(c.value)) continue;
      if (c.value === false && !c.dirty) continue; // مش بنحفظ "لا" لحد ما العميل يلمس الحقل
      answers[field.key] = typeof c.value === 'string' ? c.value.trim() : c.value;
    }
    return {
      location: compact(v.location),
      expectedBudget: v.expectedBudget != null ? Math.round(v.expectedBudget * 100) : null,
      notes: clean(v.notes),
      sectorAnswers: answers,
    };
  }

  /** الحقول الإجبارية عند الإرسال. بيعلّم الناقص وبيرجّع true لو في ناقص. */
  private markMissing(): boolean {
    const f = this.form.controls;
    const need: (AbstractControl | null)[] = [f.location.controls.governorate, f.location.controls.city];
    for (const field of this.fields()) if (field.isRequired && field.fieldType !== 'boolean') need.push(this.answers.get(field.key));

    let missing = false;
    for (const c of need) {
      if (c && isEmpty(typeof c.value === 'string' ? c.value.trim() : c.value) && !c.errors) {
        c.setErrors({ required: true });
        c.markAsTouched();
        missing = true;
      }
    }
    return missing;
  }

  private reset(): void {
    this.revalidate(this.form); // أخطاء الباك القديمة بتتمسح، والباك هيرجّع اللي لسه غلط
    this.error.set(null);
    this.savedNote.set(false);
    this.generalErrors.set([]);
  }

  /** بيعيد حساب أخطاء كل الحقول (بيمسح أخطاء الباك والإجباري المعلّمة قبل كده) */
  private revalidate(c: AbstractControl): void {
    if (c instanceof FormGroup) Object.values(c.controls).forEach((child) => this.revalidate(child));
    else if (c instanceof FormArray) c.controls.forEach((child) => this.revalidate(child));
    else c.updateValueAndValidity({ emitEvent: false });
  }

  private showInvalid(): void {
    this.form.markAllAsTouched();
    this.error.set(FORM_TEXT.fixErrors);
    // بعد ما الصفحة تترسم (كلاس .has-error بيتحط وقتها)
    afterNextRender(() => {
      const target = this.host.nativeElement.querySelector<HTMLElement>('.has-error input, .has-error select, .has-error textarea, .group-error');
      target?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      target?.focus?.({ preventScroll: true });
    }, { injector: this.injector });
  }

  private fail(err: unknown): void {
    const api = parseApiError(err);
    if (!api || api.status === 0) return this.error.set(FORM_ERRORS.offline);
    if (api.status === 429) return this.error.set(FORM_ERRORS.tooMany);
    if (api.status === 409) {
      if (/sector is no longer available/i.test(api.message)) return this.error.set(FORM_ERRORS.sectorGone);
      if (/changed while submitting/i.test(api.message)) return this.error.set(FORM_ERRORS.changed);
      return this.error.set(FORM_ERRORS.notDraft);
    }
    if (api.status === 404) return this.error.set(FORM_TEXT.notFound);
    if (api.status === 400 && api.fieldErrors.length) {
      this.applyFieldErrors(api.fieldErrors);
      return this.showInvalid();
    }
    this.error.set(FORM_ERRORS.unknown);
  }

  /** بيحط كل خطأ جاي من الباك تحت حقله ('location.city'، 'requiredItems[0].name'، 'sectorAnswers.size') */
  private applyFieldErrors(errors: ApiFieldError[]): void {
    const general: string[] = [];
    for (const e of errors) {
      const message = translateFieldError(e.field, e.message);
      const control = this.form.get(e.field.replace(/\[(\d+)\]/g, '.$1'));
      if (control) {
        control.setErrors({ server: message });
        control.markAsTouched();
      } else general.push(message);
    }
    this.generalErrors.set(general);
  }
}
