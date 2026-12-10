import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { parseApiError } from '../../../../core/api/api-error';
import { ApiService } from '../../../../core/api/api.service';
import { ApiResponse } from '../../../../core/api/api-response';
import { formatDate } from '../../../../shared/utils/date';
import { describeDiscount } from '../../../../shared/utils/discount';
import { formatEgp } from '../../../../shared/utils/money';
import { REFERRALS_TEXT } from './referrals.config';
import { MyReferrals } from './referrals.models';

/** ادعُ صحابك: كودي، تقدّمي للمكافأة الجاية، مكافآتي، ودعواتي (GET /referrals/me — عميل بس). */
@Component({
  selector: 'app-referrals',
  templateUrl: './referrals.html',
  styleUrl: './referrals.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Referrals {
  private readonly api = inject(ApiService);
  protected readonly text = REFERRALS_TEXT;
  protected readonly day = formatDate;
  protected readonly money = formatEgp;

  protected readonly data = signal<MyReferrals | null>(null);
  protected readonly state = signal<'loading' | 'ready' | 'forbidden' | 'error'>('loading');
  protected readonly copied = signal(false);

  /** نسبة التقدّم في الدورة الحالية (من 0 لـ 100) */
  protected readonly percent = computed(() => {
    const p = this.data()?.progress;
    if (!p || p.toNextReward === null) return 100;
    return Math.round(((p.requiredCount - p.toNextReward) / p.requiredCount) * 100);
  });
  protected readonly done = computed(() => { const p = this.data()?.progress; return p && p.toNextReward !== null ? p.requiredCount - p.toNextReward : (p?.requiredCount ?? 0); });

  protected readonly inviteeDiscount = computed(() => { const i = this.data()?.program.invitee; return i ? describeDiscount(i.discountType, i.discountValue, i.maxDiscount) : ''; });
  protected readonly how = computed(() => {
    const p = this.data()?.program;
    if (!p) return [];
    return this.text.how({
      invitee: this.inviteeDiscount(), min: formatEgp(p.invitee.minOrderValue), count: p.reward.requiredCount,
      reward: describeDiscount(p.reward.discountType, p.reward.discountValue, p.reward.maxDiscount), days: p.reward.validityDays,
    });
  });
  protected readonly whatsapp = computed(() => {
    const code = this.data()?.code;
    return code ? `https://wa.me/?text=${encodeURIComponent(this.text.shareText(code, this.inviteeDiscount()))}` : null;
  });

  constructor() { this.load(); }

  protected load(): void {
    this.state.set('loading');
    this.api.get<ApiResponse<MyReferrals>>('/referrals/me').subscribe({
      next: (r) => { this.data.set(r.data); this.state.set('ready'); },
      error: (e: unknown) => this.state.set(parseApiError(e)?.status === 403 ? 'forbidden' : 'error'),
    });
  }

  protected discount(r: { discountType: 'percentage' | 'fixed'; discountValue: number; maxDiscount: number | null }): string { return describeDiscount(r.discountType, r.discountValue, r.maxDiscount); }

  protected async copy(): Promise<void> {
    const code = this.data()?.code;
    if (!code) return;
    try { await navigator.clipboard.writeText(code); this.copied.set(true); setTimeout(() => this.copied.set(false), 2000); } catch { /* المتصفح منع النسخ: الكود ظاهر وممكن يتنسخ يدوي */ }
  }
}
