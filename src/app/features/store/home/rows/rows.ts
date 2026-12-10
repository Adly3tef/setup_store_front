import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { Category } from '../../../../shared/models/category';
import { Product } from '../../../../shared/models/product';
import { localized } from '../../../../shared/utils/localized';
import { STORE_PATHS } from '../../store-paths';
import { HOME_ROWS } from '../home.config';
import { HomeService } from '../home.service';
import { ProductRow } from './product-row';

interface Row { key: string; title: string; link: string | string[]; items: Product[]; showCategory: boolean }

/** صفوف المنتجات في الرئيسية: عروض اليوم، وصل حديثاً، وصف لكل قسم من أول الأقسام. */
@Component({
  selector: 'app-home-rows',
  imports: [ProductRow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (r of rows(); track r.key) {
      <app-product-row [class.mobile-extra]="$index >= 4" [title]="r.title" [products]="r.items" [linkPath]="r.link" [showCategory]="r.showCategory" />
    }
  `,
  styles: `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
    /* الموبايل: بنختصر الصفوف الزيادة عشان الصفحة متطولش */
    @media (max-width: 560px) { .mobile-extra { display: none; } }
  `,
})
export class HomeRows {
  private readonly home = inject(HomeService);
  private readonly offers = toSignal(this.home.offers().pipe(catchError(() => of<Product[]>([]))), { initialValue: [] });
  private readonly pool = toSignal(this.home.pool().pipe(catchError(() => of<Product[]>([]))), { initialValue: [] });
  private readonly cats = toSignal(this.home.categories().pipe(catchError(() => of<Category[]>([]))), { initialValue: [] });

  protected readonly rows = computed<Row[]>(() => {
    const out: Row[] = [];
    const seen = new Set<string>();
    /** كل صف بيتجنّب المنتجات اللي ظهرت في صف قبله (عشان الزائر مايشوفش نفس الحاجة) */
    const fresh = (items: Product[]) => {
      const list = items.filter((p) => !seen.has(p._id));
      list.forEach((p) => seen.add(p._id));
      return list;
    };
    const offers = fresh(this.offers());
    if (offers.length) out.push({ key: 'offers', title: HOME_ROWS.offersTitle, link: STORE_PATHS.offers, items: offers, showCategory: true });

    const pool = this.pool();
    const newest = fresh(pool.slice(0, HOME_ROWS.newCount));
    if (newest.length) out.push({ key: 'new', title: HOME_ROWS.newTitle, link: STORE_PATHS.store, items: newest, showCategory: true });

    let rowsLeft = HOME_ROWS.categoryRows;
    for (const c of this.cats()) {
      if (!rowsLeft) break;
      const items = pool.filter((p) => p.category?._id === c._id && !seen.has(p._id)).slice(0, HOME_ROWS.perRow);
      if (items.length >= HOME_ROWS.minPerRow) {
        fresh(items);
        out.push({ key: c._id, title: localized(c.name), link: [STORE_PATHS.category, c.slug], items, showCategory: false });
        rowsLeft--;
      }
    }
    return out;
  });
}
