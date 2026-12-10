import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

/**
 * نجوم التقييم. readonly (الافتراضي): عرض بس، بيقبل كسور (4.3) وبيقرأها الـ aria-label.
 * غير readonly: اختيار 1-5 بأزرار radio (يتحكم فيه الكيبورد)، والقيمة بتتبعت في (changed).
 */
@Component({
  selector: 'app-star-rating',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (readonly()) {
      <span class="stars" role="img" [attr.aria-label]="value() + ' من 5'">
        @for (s of slots; track s) { <span class="star" [style.--fill]="fill(s)">★</span> }
      </span>
    } @else {
      <div class="stars input" role="radiogroup" aria-label="التقييم">
        @for (s of slots; track s) {
          <button type="button" class="star btn" [class.on]="s <= value()" role="radio" [attr.aria-checked]="value() === s" [attr.aria-label]="s + ' من 5'" (click)="changed.emit(s)">★</button>
        }
      </div>
    }
  `,
  styles: `
    :host { display: inline-flex; }
    .stars { display: inline-flex; gap: 2px; direction: ltr; line-height: 1; font-size: var(--star-size, 18px); }
    .star { position: relative; color: #cfc9ba; background: none; border: 0; padding: 0; font: inherit; }
    .star::before { content: '★'; position: absolute; inset: 0; width: calc(var(--fill, 0) * 100%); overflow: hidden; color: var(--gold, #c8962b); }
    .btn { cursor: pointer; padding: 2px; font-size: 30px; transition: color 0.1s; }
    .btn.on { color: var(--gold, #c8962b); }
    .btn:hover { color: var(--gold, #c8962b); }
    .btn:focus-visible { outline: 2px solid var(--green); outline-offset: 2px; border-radius: 6px; }
    .btn::before { display: none; }
  `,
})
export class StarRating {
  readonly value = input(0);
  readonly readonly = input(true);
  readonly changed = output<number>();
  protected readonly slots = [1, 2, 3, 4, 5];
  protected readonly clamp = computed(() => Math.max(0, Math.min(5, this.value())));
  protected fill(slot: number): number { return Math.max(0, Math.min(1, this.clamp() - (slot - 1))); }
}
