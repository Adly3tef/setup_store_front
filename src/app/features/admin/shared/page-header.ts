import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** عنوان الصفحة + (اختياري) رابط رجوع. محتوى إضافي (أزرار) بيتحط جواه ويظهر على الجنب. */
@Component({
  selector: 'adm-page-header',
  imports: [RouterLink],
  template: `
    <header class="adm-head">
      <div>
        @if (back()) { <a class="adm-back" [routerLink]="back()">‹ {{ backLabel() }}</a> }
        <h1>{{ title() }}</h1>
        @if (subtitle()) { <p class="adm-muted">{{ subtitle() }}</p> }
      </div>
      <div class="adm-head-actions"><ng-content /></div>
    </header>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageHeader {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly back = input('');
  readonly backLabel = input('رجوع');
}
