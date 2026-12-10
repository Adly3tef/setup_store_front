import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** حالة تحميل / خطأ (مع إعادة المحاولة) / فاضي — بشكل موحّد في كل الشاشات. */
@Component({
  selector: 'adm-state',
  template: `
    @switch (kind()) {
      @case ('loading') { <div class="adm-state" role="status"><span class="adm-spin" aria-hidden="true"></span>جاري التحميل...</div> }
      @case ('error') {
        <div class="adm-state err" role="alert">
          <p>{{ message() || 'حصلت مشكلة في تحميل البيانات.' }}</p>
          <button type="button" class="adm-btn" (click)="retry.emit()">إعادة المحاولة</button>
        </div>
      }
      @default { <div class="adm-state">{{ message() || 'مفيش بيانات.' }}</div> }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StateBox {
  readonly kind = input.required<'loading' | 'error' | 'empty'>();
  readonly message = input('');
  readonly retry = output<void>();
}
