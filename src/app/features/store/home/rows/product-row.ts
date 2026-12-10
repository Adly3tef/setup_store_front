import { afterNextRender, ChangeDetectionStrategy, Component, ElementRef, inject, input, NgZone, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product } from '../../../../shared/models/product';
import { ProductCard } from '../../product-card/product-card';
import { HOME_VIEW_ALL } from '../home.config';

/** صف منتجات أفقي (زي المتاجر الكبيرة): عنوان + "عرض الكل" + سحب/أسهم. */
@Component({
  selector: 'app-product-row',
  imports: [RouterLink, ProductCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="panel" [attr.aria-label]="title()">
      <header>
        <h2>{{ title() }}</h2>
        @if (linkPath(); as path) { <a [routerLink]="path">{{ HOME_VIEW_ALL }} ›</a> }
      </header>
      <div class="wrap">
        <button type="button" class="nav prev" aria-label="السابق" [hidden]="atStart()" (click)="scroll(-1)"><span aria-hidden="true">›</span></button>
        <ul #track tabindex="0" [attr.aria-label]="title()" >
          @for (p of products(); track p._id) {
            <li><app-product-card [product]="p" [showCategory]="showCategory()" /></li>
          }
        </ul>
        <button type="button" class="nav next" aria-label="التالي" [hidden]="atEnd()" (click)="scroll(1)"><span aria-hidden="true">‹</span></button>
      </div>
    </section>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    header { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
    h2 { margin: 0; font-size: clamp(1.1rem, 1.8vw, 1.4rem); font-weight: 700; color: var(--ink); }
    header a { flex: none; font-size: 14px; font-weight: 600; color: var(--green); }
    header a:hover { text-decoration: underline; }
    .wrap { position: relative; min-width: 0; }
    ul { display: flex; gap: 14px; margin: 0; padding: 2px 2px 6px; list-style: none; overflow-x: auto; overscroll-behavior-x: contain; -webkit-overflow-scrolling: touch; scrollbar-width: none; }
    ul::-webkit-scrollbar { display: none; }
    li { flex: 0 0 clamp(168px, 18vw, 218px); }
    @media (hover: none) { ul { scroll-snap-type: x proximity; } li { scroll-snap-align: start; } }
    .nav { position: absolute; top: 38%; z-index: 2; display: grid; place-items: center; width: 40px; height: 72px; border: 1px solid var(--line); background: rgb(255 255 255 / 0.95); box-shadow: 0 2px 8px rgb(0 0 0 / 0.15); font-size: 28px; line-height: 1; color: var(--ink); cursor: pointer; }
    .nav[hidden] { display: none; }
    .nav:hover { background: #fff; color: var(--green); }
    .nav:focus-visible { outline: 3px solid var(--green); }
    .prev { inset-inline-start: -8px; border-radius: 0 8px 8px 0; }
    .next { inset-inline-end: -8px; border-radius: 8px 0 0 8px; }
    @media (hover: none), (max-width: 760px) { .nav { display: none; } li { flex-basis: 156px; } }
  `,
})
export class ProductRow {
  readonly title = input.required<string>();
  readonly products = input.required<Product[]>();
  readonly linkPath = input<string | string[] | null>(null);
  readonly showCategory = input(false);
  protected readonly HOME_VIEW_ALL = HOME_VIEW_ALL;
  private readonly track = viewChild.required<ElementRef<HTMLUListElement>>('track');

  protected readonly atStart = signal(true);
  protected readonly atEnd = signal(false);

  private readonly zone = inject(NgZone);

  constructor() {
    afterNextRender(() => {
      this.update();
      // السكرول برا الـzone وبـrAF: مفيش change detection على كل فريم
      const el = this.track().nativeElement;
      let raf = 0;
      this.zone.runOutsideAngular(() =>
        el.addEventListener('scroll', () => {
          if (raf) return;
          raf = requestAnimationFrame(() => { raf = 0; this.update(); });
        }, { passive: true }),
      );
    });
  }

  /** بيخفي السهم اللي مالوش لازمة (في أول الصف أو آخره) */
  protected update(): void {
    const el = this.track().nativeElement;
    const max = el.scrollWidth - el.clientWidth;
    const pos = Math.abs(el.scrollLeft); // في RTL القيمة سالبة
    const start = pos < 4, end = max - pos < 4;
    if (start !== this.atStart() || end !== this.atEnd()) this.zone.run(() => { this.atStart.set(start); this.atEnd.set(end); });
  }

  protected scroll(dir: 1 | -1): void {
    const el = this.track().nativeElement;
    const rtl = getComputedStyle(el).direction === 'rtl';
    el.scrollBy({ left: dir * (rtl ? -1 : 1) * el.clientWidth * 0.85, behavior: 'smooth' });
  }
}
