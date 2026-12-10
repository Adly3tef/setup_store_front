import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/api/api.service';
import { ApiResponse } from '../../../core/api/api-response';
import { AuthService } from '../../../core/auth/auth.service';
import { formatDate } from '../../../shared/utils/date';
import { describeDiscount } from '../../../shared/utils/discount';
import { formatEgp } from '../../../shared/utils/money';
import { STORE_PATHS } from '../store-paths';

/** GET /comeback/me (عميل بس). الفلوس بالقرش. */
interface ComebackMe {
  enabled: boolean;
  eligible: boolean;
  /** disabled | no_delivered_order | expired | already_used */
  reason: string | null;
  expiresAt: string | null;
  daysLeft: number | null;
  lastDeliveredOrder: string | null;
  program: { discountType: 'percentage' | 'fixed'; discountValue: number; maxDiscount: number | null; minOrderValue: number; windowDays: number };
}

/**
 * شريط "اطلب تاني واحصل على خصم": بيظهر بس لعميل مسجّل دخول والعرض مفتوح له دلوقتي.
 * أي خطأ أو غياب العرض = مفيش حاجة تظهر (مش مهم نزعج الزائر).
 */
@Component({
  selector: 'app-comeback-banner',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (offer(); as o) {
      <aside class="banner" [class.spaced]="spaced()" role="note" aria-label="عرض العودة">
        <span class="ic" aria-hidden="true">🎁</span>
        <p>
          <strong>اطلب تاني واحصل على خصم {{ discount() }}</strong>
          <span>{{ minText() }} العرض ساري لحد {{ day(o.expiresAt!) }} (باقي {{ o.daysLeft }} {{ o.daysLeft === 1 ? 'يوم' : 'أيام' }}) وبيتطبّق تلقائي في السلة.</span>
        </p>
        <a [routerLink]="paths.store">تسوّق دلوقتي</a>
      </aside>
    }
  `,
  styles: `
    /* فاضي = مفيش صندوق خالص (عشان فجوة الـ grid في الرئيسية متظهرش من عنصر فاضي) */
    :host { display: contents; }
    .spaced { margin-bottom: 20px; }
    .banner { display: flex; align-items: center; gap: 14px; padding: 14px 18px; background: linear-gradient(90deg, #fff4d6, #fdf9ee); border: 1px solid #ecd9a0; border-radius: 12px; }
    .ic { font-size: 1.6rem; flex: none; }
    p { margin: 0; display: grid; gap: 2px; flex: 1 1 0; min-width: 0; line-height: 1.6; } strong { color: #6b4a00; } span:not(.ic) { font-size: 14px; color: var(--muted); }
    a { flex: none; padding: 9px 18px; font-weight: 700; font-size: 14px; color: var(--white); background: var(--green); border-radius: 10px; }
    a:hover { background: var(--green-dark); } a:focus-visible { outline: 3px solid var(--green); outline-offset: 3px; }
    @media (max-width: 560px) { .banner { flex-wrap: wrap; } a { width: 100%; text-align: center; } }
  `,
})
export class ComebackBanner {
  /** true في الصفحات اللي مفيهاش gap بين العناصر (السلة) */
  readonly spaced = input(false);
  private readonly auth = inject(AuthService);
  protected readonly paths = STORE_PATHS;
  protected readonly day = formatDate;
  protected readonly offer = signal<ComebackMe | null>(null);
  protected readonly discount = computed(() => { const p = this.offer()?.program; return p ? describeDiscount(p.discountType, p.discountValue, p.maxDiscount) : ''; });
  protected readonly minText = computed(() => { const m = this.offer()?.program.minOrderValue; return m ? `لأي طلب منتجاته ${formatEgp(m)} أو أكتر.` : ''; });

  constructor() {
    if (this.auth.user()?.role !== 'customer') return;
    inject(ApiService).get<ApiResponse<ComebackMe>>('/comeback/me').subscribe({
      next: (r) => this.offer.set(r.data.enabled && r.data.eligible && r.data.expiresAt ? r.data : null),
      error: () => undefined,
    });
  }
}
