import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output } from '@angular/core';

/** بحث بتأخير (debounce) عشان مانبعتش طلب مع كل حرف. القيمة الابتدائية من الرابط. */
@Component({
  selector: 'adm-search',
  template: `
    <label class="adm-search">
      <svg class="ico" aria-hidden="true"><use href="#i-search" /></svg>
      <input type="search" [value]="value()" [placeholder]="placeholder()" [attr.aria-label]="placeholder()" (input)="onInput($any($event.target).value)" />
    </label>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchBox {
  readonly value = input('');
  readonly placeholder = input('بحث...');
  readonly delay = input(350);
  readonly searched = output<string>();

  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected onInput(text: string): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.searched.emit(text.trim()), this.delay());
  }
}
