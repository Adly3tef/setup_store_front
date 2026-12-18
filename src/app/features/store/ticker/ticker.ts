import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { localized } from '../../../shared/utils/localized';
import { CatalogService } from '../catalog.service';

const CHAR_PX = 9; // تقدير عرض الحرف عشان نعرف نكرّر النص ونحسب سرعة اللفّة
const MIN_HALF_PX = 1800; // نص الشريط لازم يغطي أعرض شاشة عشان مايبانش فراغ
const SPEED_PX_S = 60;

/**
 * الشريط المتحرك تحت الناف بار (tickerText من إعدادات الموقع، كل سطر رسالة).
 * بيختفي لو الأدمن أخفاه (tickerEnabled = false) أو مسح النص. بيقف لما الماوس يقف عليه،
 * ولو الجهاز مفعّل "تقليل الحركة" بيتحوّل لنص ثابت من غير لفّ.
 */
@Component({
  selector: 'app-ticker',
  template: `
    @if (items().length) {
      <div class="ticker" role="region" aria-label="إعلانات">
        <div class="viewport" dir="ltr">
          <div class="track" [style.animation-duration.s]="seconds()">
            @for (half of halves; track half) {
              <div class="half" [attr.aria-hidden]="half === 1 ? 'true' : null">
                @for (t of repeated(); track $index) { <span dir="rtl">{{ t }}</span> }
              </div>
            }
          </div>
        </div>
        <p class="still container">{{ items().join(' · ') }}</p>
      </div>
    }
  `,
  styles: `
    :host { display: block; }
    .ticker { color: var(--green-dark); background: var(--cream); border-bottom: 1px solid var(--line); font-size: 14px; font-weight: 700; line-height: 1; }
    .viewport { overflow: hidden; }
    .track { display: flex; width: max-content; animation: ticker-move linear infinite; }
    .viewport:hover .track { animation-play-state: paused; }
    .half { display: flex; flex: none; align-items: center; }
    .half span { padding: 11px 28px; white-space: nowrap; }
    .half span::after { content: '•'; margin-inline-start: 56px; color: var(--gold); }
    .still { display: none; margin: 0; padding-block: 9px; text-align: center; line-height: 1.6; }
    /* الشريط بيتحرك لليمين (العربي بيتقري من اليمين لليسار فالكلام الجديد بيدخل من الشمال) */
    @keyframes ticker-move { from { transform: translateX(-50%); } to { transform: translateX(0); } }
    @media (prefers-reduced-motion: reduce) { .viewport { display: none; } .still { display: block; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Ticker {
  private readonly settings = toSignal(inject(CatalogService).settings().pipe(catchError(() => of(null))), { initialValue: null });
  protected readonly halves = [0, 1];

  /** الرسائل: سطر لكل رسالة (الأسطر الفاضية بتتشال) */
  protected readonly items = computed(() => {
    const s = this.settings();
    if (!s || s.tickerEnabled === false) return [];
    return localized(s.tickerText).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  });

  /** عرض الرسايل كلها بالتقريب بالبكسل (للتكرار والسرعة) */
  private readonly oneRoundPx = computed(() => this.items().reduce((sum, t) => sum + t.length * CHAR_PX + 112, 0));
  private readonly rounds = computed(() => Math.min(30, Math.max(1, Math.ceil(MIN_HALF_PX / Math.max(1, this.oneRoundPx())))));
  protected readonly repeated = computed(() => Array.from({ length: this.rounds() }, () => this.items()).flat());
  protected readonly seconds = computed(() => Math.max(15, Math.round((this.oneRoundPx() * this.rounds()) / SPEED_PX_S)));
}
