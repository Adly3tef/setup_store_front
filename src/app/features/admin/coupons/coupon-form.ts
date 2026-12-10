import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { formatEgp } from '../../../shared/utils/money';
import { ADMIN_PATHS } from '../admin-paths';
import { AdminCouponsService, CouponPayload } from '../admin-coupons.service';
import { AdminCoupon } from '../admin.models';
import { ActionRunner, apiMessage } from '../shared/action-runner';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { fromDateInput, toDateInput } from '../shared/date-input';
import { PageHeader } from '../shared/page-header';
import { StateBox } from '../shared/state-box';
import { COUPON_STATUS_LABELS, COUPON_STATUS_TONE } from './coupon-config';

const toPiasters = (egp: number | string | null): number => Math.round(Number(egp) * 100);
const blank = (v: unknown) => v == null || `${v}` === '';

/** النسبة لازم تكون من 1 لـ 100 (لما النوع نسبة) */
function percentageRange(group: AbstractControl): ValidationErrors | null {
  const type = group.get('discountType')?.value;
  const value = Number(group.get('discountValue')?.value);
  if (type !== 'percentage') return null;
  if (value > 100) return { percentTooHigh: true };
  return value > 0 && Math.round(value) < 1 ? { percentTooLow: true } : null;
}

/** إضافة/تعديل كوبون. الكود مبيتغيّرش بعد الإنشاء، والكوبون اللي اتستخدم متقدرش تحذفه (أوقفه). */
@Component({
  selector: 'adm-coupon-form',
  imports: [ReactiveFormsModule, RouterLink, PageHeader, StateBox, ConfirmDialog],
  templateUrl: './coupon-form.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CouponForm {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(AdminCouponsService);
  private readonly nn = inject(FormBuilder).nonNullable;
  protected readonly act = new ActionRunner();

  protected readonly listPath = ADMIN_PATHS.coupons;
  protected readonly labels = COUPON_STATUS_LABELS;
  protected readonly tones = COUPON_STATUS_TONE;
  protected readonly money = formatEgp;

  private readonly idParam = toSignal(this.route.paramMap.pipe(map((p) => p.get('id'))), { initialValue: this.route.snapshot.paramMap.get('id') });
  protected readonly id = computed(() => (this.idParam() && this.idParam() !== 'new' ? this.idParam()! : null));
  protected readonly isNew = computed(() => !this.id());

  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly loadError = signal('');
  protected readonly coupon = signal<AdminCoupon | null>(null);
  protected readonly confirmDelete = signal(false);

  protected readonly form = this.nn.group(
    {
      code: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9_-]{3,30}$/)]],
      description: ['', Validators.maxLength(200)],
      discountType: ['percentage' as 'percentage' | 'fixed'],
      discountValue: this.nn.control<number | null>(null, [Validators.required, Validators.min(0.01)]),
      maxDiscount: this.nn.control<number | null>(null, Validators.min(0.01)),
      minOrderValue: this.nn.control<number | null>(0, Validators.min(0)),
      startsAt: [''],
      expiresAt: [''],
      maxUses: this.nn.control<number | null>(null, Validators.min(1)),
      maxUsesPerUser: this.nn.control<number | null>(1, [Validators.required, Validators.min(1), Validators.max(100)]),
      isActive: [true],
    },
    { validators: percentageRange },
  );

  protected readonly isPercent = signal(true);

  constructor() {
    this.form.controls.discountType.valueChanges.subscribe((t) => this.isPercent.set(t === 'percentage'));
    this.load();
  }

  protected load(): void {
    const id = this.id();
    if (!id) { this.state.set('ready'); return; }
    this.state.set('loading');
    this.service.byId(id).subscribe({
      next: (c) => { this.fill(c); this.state.set('ready'); },
      error: (e: unknown) => { this.loadError.set(apiMessage(e, 'الكوبون مش موجود.')); this.state.set('error'); },
    });
  }

  private fill(c: AdminCoupon): void {
    this.coupon.set(c);
    const percent = c.discountType === 'percentage';
    this.isPercent.set(percent);
    this.form.patchValue({
      code: c.code, description: c.description ?? '', discountType: c.discountType,
      discountValue: percent ? c.discountValue : c.discountValue / 100,
      maxDiscount: c.maxDiscount == null ? null : c.maxDiscount / 100,
      minOrderValue: (c.minOrderValue ?? 0) / 100,
      startsAt: toDateInput(c.startsAt), expiresAt: toDateInput(c.expiresAt),
      maxUses: c.maxUses ?? null, maxUsesPerUser: c.maxUsesPerUser, isActive: c.isActive,
    });
    this.form.controls.code.disable();
    this.form.markAsPristine();
  }

  private payload(): CouponPayload {
    const v = this.form.getRawValue();
    const percent = v.discountType === 'percentage';
    return {
      ...(this.isNew() && { code: v.code.trim().toUpperCase() }),
      description: v.description.trim() || null,
      discountType: v.discountType,
      // نسبة: رقم صحيح. ثابت: بالجنيه في الفورم وبالقرش في الباك
      discountValue: percent ? Math.round(Number(v.discountValue)) : toPiasters(v.discountValue),
      // الحد الأقصى للخصم للنسبة بس
      maxDiscount: percent && !blank(v.maxDiscount) ? toPiasters(v.maxDiscount) : null,
      minOrderValue: blank(v.minOrderValue) ? 0 : toPiasters(v.minOrderValue),
      startsAt: fromDateInput(v.startsAt),
      expiresAt: fromDateInput(v.expiresAt, true),
      maxUses: blank(v.maxUses) ? null : Number(v.maxUses),
      maxUsesPerUser: Number(v.maxUsesPerUser),
      isActive: v.isActive,
    };
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.act.error.set('في حقول محتاجة تصحيح (متعلّمة بالأحمر).');
      return;
    }
    const payload = this.payload();
    if (this.isNew()) {
      this.act.run('save', this.service.create(payload), {
        ok: 'تم إضافة الكوبون', toastError: false,
        done: (c) => { this.form.markAsPristine(); void this.router.navigate([ADMIN_PATHS.coupon(c._id)], { replaceUrl: true }); },
      });
    } else {
      this.act.run('save', this.service.update(this.id()!, payload), { ok: 'تم حفظ الكوبون', toastError: false, done: (c) => this.fill(c) });
    }
  }

  protected remove(): void {
    this.act.run('delete', this.service.remove(this.id()!), {
      ok: 'تم حذف الكوبون', toastError: false,
      done: () => { this.form.markAsPristine(); void this.router.navigate([ADMIN_PATHS.coupons]); },
    });
  }

  protected invalid(name: string): boolean {
    const c = this.form.get(name);
    return !!c && c.touched && c.invalid;
  }
}
