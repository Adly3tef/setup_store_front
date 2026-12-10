import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminGrowthService } from '../admin-growth.service';
import { ComebackSettings, DiscountKind, ReferralSettings } from '../admin.models';
import { egpToPiasters } from '../fitout/fitout-admin.config';
import { ActionRunner, apiMessage } from '../shared/action-runner';
import { PageHeader } from '../shared/page-header';
import { StateBox } from '../shared/state-box';

const egp = (piasters: number) => piasters / 100;

/**
 * إعدادات الإحالة والعودة. النسبة 1-100 لو "نسبة"، والمبالغ بالجنيه في الفورم وبالقرش في الباك.
 * التغيير بيأثّر على الدعوات الجاية بس (اللي استخدمت الخصم قبل كده بتحتفظ بنسختها).
 */
@Component({
  selector: 'adm-growth-settings',
  imports: [ReactiveFormsModule, PageHeader, StateBox],
  templateUrl: './growth-settings.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GrowthSettings {
  private readonly service = inject(AdminGrowthService);
  private readonly nn = inject(FormBuilder).nonNullable;
  protected readonly refAct = new ActionRunner();
  protected readonly cbAct = new ActionRunner();

  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly loadError = signal('');

  private readonly money = [Validators.required, Validators.min(0)];
  protected readonly referral = this.nn.group({
    enabled: false,
    inviteeDiscountType: 'percentage' as DiscountKind,
    inviteeDiscountValue: [5, [Validators.required, Validators.min(1)]],
    inviteeMaxDiscount: [100, this.money],
    minOrderValue: [500, this.money],
    requiredCount: [5, [Validators.required, Validators.min(1), Validators.max(1000), Validators.pattern(/^\d+$/)]],
    rewardDiscountType: 'percentage' as DiscountKind,
    rewardDiscountValue: [10, [Validators.required, Validators.min(1)]],
    rewardMaxDiscount: [500, this.money],
    rewardValidityDays: [60, [Validators.required, Validators.min(1), Validators.max(365), Validators.pattern(/^\d+$/)]],
    maxRewardsPerUser: [3, [Validators.required, Validators.min(1), Validators.max(100), Validators.pattern(/^\d+$/)]],
  });
  protected readonly comeback = this.nn.group({
    enabled: false,
    discountType: 'percentage' as DiscountKind,
    discountValue: [5, [Validators.required, Validators.min(1)]],
    maxDiscount: [100, this.money],
    minOrderValue: [500, this.money],
    windowDays: [7, [Validators.required, Validators.min(1), Validators.max(90), Validators.pattern(/^\d+$/)]],
  });

  constructor() { this.load(); }

  protected load(): void {
    this.state.set('loading');
    let pending = 2;
    const done = () => { if (--pending === 0) this.state.set('ready'); };
    const fail = (e: unknown) => { this.loadError.set(apiMessage(e, 'تعذّر تحميل الإعدادات.')); this.state.set('error'); };
    this.service.referralSettings().subscribe({ next: (s) => { this.fillReferral(s); done(); }, error: fail });
    this.service.comebackSettings().subscribe({ next: (s) => { this.fillComeback(s); done(); }, error: fail });
  }

  /** قيمة الخصم: نسبة زي ما هي، أو جنيه لو ثابت */
  private shown(kind: DiscountKind, v: number): number { return kind === 'percentage' ? v : egp(v); }
  private sent(kind: DiscountKind, v: number | string): number { return kind === 'percentage' ? Math.round(Number(v)) : egpToPiasters(v); }

  private fillReferral(s: ReferralSettings): void {
    this.referral.reset({
      enabled: s.enabled, inviteeDiscountType: s.inviteeDiscountType, inviteeDiscountValue: this.shown(s.inviteeDiscountType, s.inviteeDiscountValue),
      inviteeMaxDiscount: egp(s.inviteeMaxDiscount), minOrderValue: egp(s.minOrderValue), requiredCount: s.requiredCount,
      rewardDiscountType: s.rewardDiscountType, rewardDiscountValue: this.shown(s.rewardDiscountType, s.rewardDiscountValue),
      rewardMaxDiscount: egp(s.rewardMaxDiscount), rewardValidityDays: s.rewardValidityDays, maxRewardsPerUser: s.maxRewardsPerUser,
    });
  }
  private fillComeback(s: ComebackSettings): void {
    this.comeback.reset({ enabled: s.enabled, discountType: s.discountType, discountValue: this.shown(s.discountType, s.discountValue), maxDiscount: egp(s.maxDiscount), minOrderValue: egp(s.minOrderValue), windowDays: s.windowDays });
  }

  protected isPercent(kind: DiscountKind): boolean { return kind === 'percentage'; }

  /** النسبة لازم 1-100 (الباك بيرفض أكتر من كده) */
  private percentOk(kind: DiscountKind, v: number): boolean { return kind !== 'percentage' || (v >= 1 && v <= 100); }

  protected saveReferral(): void {
    const v = this.referral.getRawValue();
    if (this.referral.invalid || !this.percentOk(v.inviteeDiscountType, v.inviteeDiscountValue) || !this.percentOk(v.rewardDiscountType, v.rewardDiscountValue)) {
      this.referral.markAllAsTouched(); this.refAct.error.set('راجع القيم (النسبة من 1 لـ 100).'); return;
    }
    const body: Partial<ReferralSettings> = {
      enabled: v.enabled, inviteeDiscountType: v.inviteeDiscountType, inviteeDiscountValue: this.sent(v.inviteeDiscountType, v.inviteeDiscountValue),
      inviteeMaxDiscount: Math.max(1, egpToPiasters(v.inviteeMaxDiscount)), minOrderValue: egpToPiasters(v.minOrderValue), requiredCount: Number(v.requiredCount),
      rewardDiscountType: v.rewardDiscountType, rewardDiscountValue: this.sent(v.rewardDiscountType, v.rewardDiscountValue),
      rewardMaxDiscount: Math.max(1, egpToPiasters(v.rewardMaxDiscount)), rewardValidityDays: Number(v.rewardValidityDays), maxRewardsPerUser: Number(v.maxRewardsPerUser),
    };
    this.refAct.run('save', this.service.saveReferralSettings(body), { toastError: false, ok: 'اتحفظت إعدادات الإحالة', done: (s) => this.fillReferral(s) });
  }

  protected saveComeback(): void {
    const v = this.comeback.getRawValue();
    if (this.comeback.invalid || !this.percentOk(v.discountType, v.discountValue)) { this.comeback.markAllAsTouched(); this.cbAct.error.set('راجع القيم (النسبة من 1 لـ 100).'); return; }
    const body: Partial<ComebackSettings> = {
      enabled: v.enabled, discountType: v.discountType, discountValue: this.sent(v.discountType, v.discountValue),
      maxDiscount: Math.max(1, egpToPiasters(v.maxDiscount)), minOrderValue: egpToPiasters(v.minOrderValue), windowDays: Number(v.windowDays),
    };
    this.cbAct.run('save', this.service.saveComebackSettings(body), { toastError: false, ok: 'اتحفظت إعدادات العودة', done: (s) => this.fillComeback(s) });
  }
}
