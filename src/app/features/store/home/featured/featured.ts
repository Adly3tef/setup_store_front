import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { Product } from '../../../../shared/models/product';
import { ProductCard } from '../../product-card/product-card';
import { HOME_FEATURED, HOME_VIEW_ALL } from '../home.config';
import { HomeService } from '../home.service';

/** "العناصر المميزة": شبكة منتجات isFeatured (الأدمن بيعلّمها من فورم المنتج). مبتظهرش لو مفيش. */
@Component({
  selector: 'app-home-featured',
  imports: [RouterLink, ProductCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (items().length) {
      <section class="panel" aria-labelledby="hf-title">
        <header>
          <div>
            <span class="eyebrow">★ {{ cfg.title }}</span>
            <h2 id="hf-title">{{ cfg.subtitle }}</h2>
          </div>
          <a [routerLink]="cfg.allPath">{{ viewAll }} ›</a>
        </header>
        <ul>
          @for (p of items(); track p._id) { <li><app-product-card [product]="p" [showCategory]="true" /></li> }
        </ul>
      </section>
    }
  `,
  styles: `
    :host { display: block; min-width: 0; }
    header { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
    .eyebrow { display: block; font-size: 13px; font-weight: 700; color: var(--gold-dark); letter-spacing: .02em; margin-bottom: 2px; }
    h2 { margin: 0; font-family: var(--font-display); font-size: clamp(1.2rem, 2vw, 1.6rem); color: var(--ink); }
    header a { flex: none; font-size: 14px; font-weight: 600; color: var(--green); } header a:hover { text-decoration: underline; }
    ul { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; margin: 0; padding: 0; list-style: none; }
    @media (max-width: 1000px) { ul { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    @media (max-width: 700px) { ul { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; } }
  `,
})
export class HomeFeatured {
  private readonly home = inject(HomeService);
  protected readonly cfg = HOME_FEATURED;
  protected readonly viewAll = HOME_VIEW_ALL;
  private readonly all = toSignal(this.home.featured().pipe(catchError(() => of<Product[]>([]))), { initialValue: [] });
  protected readonly items = computed(() => this.all().slice(0, HOME_FEATURED.limit));
}
