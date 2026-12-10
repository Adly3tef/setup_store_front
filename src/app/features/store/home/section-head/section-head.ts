import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HOME_VIEW_ALL } from '../home.config';

/** عنوان قسم في الرئيسية: العنوان على اليمين ورابط "عرض الكل" على الشمال (الرابط اختياري). */
@Component({
  selector: 'app-section-head',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2>{{ title() }}</h2>
    @if (linkPath(); as path) {
      <a [routerLink]="path">{{ linkLabel() }}</a>
    }
  `,
  styles: `
    :host { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; margin-bottom: 20px; }
    h2 { font-family: var(--font-display); font-size: clamp(1.35rem, 2.2vw, 1.85rem); font-weight: 700; line-height: 1.4; color: var(--ink); }
    a { flex: none; font-size: 14px; font-weight: 600; color: var(--green); border-bottom: 1px solid transparent; transition: border-color 0.2s; }
    a:hover { border-bottom-color: currentColor; }
    a:focus-visible { outline: 2px solid var(--green); outline-offset: 3px; border-radius: 4px; }
  `,
})
export class SectionHead {
  readonly title = input.required<string>();
  /** لو فاضي مفيش رابط */
  readonly linkPath = input<string | null>(null);
  readonly linkLabel = input(HOME_VIEW_ALL);
}
