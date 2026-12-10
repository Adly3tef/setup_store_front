import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { localized } from '../../../shared/utils/localized';
import { formatEgp } from '../../../shared/utils/money';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { ADMIN_PATHS } from '../admin-paths';
import { AdminCategoriesService } from '../admin-categories.service';
import { AdminProductsService } from '../admin-products.service';
import { AdminCategory, AdminProduct } from '../admin.models';
import { ActionRunner } from '../shared/action-runner';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { listResource } from '../shared/list-state';
import { PageHeader } from '../shared/page-header';
import { SearchBox } from '../shared/search-box';
import { StateBox } from '../shared/state-box';

/** حد المخزون المنخفض (نفس اللي الداشبورد بتعتبره "قرب يخلص") */
const LOW = 5;

/** قايمة المنتجات: بحث (اسم/SKU)، فلتر القسم والحالة والمخزون المنخفض، وتعديل المخزون سريعاً. */
@Component({
  selector: 'adm-products-list',
  imports: [RouterLink, Pagination, PageHeader, SearchBox, StateBox, ConfirmDialog],
  templateUrl: './products-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsList {
  private readonly service = inject(AdminProductsService);
  protected readonly act = new ActionRunner();

  protected readonly list = listResource(['status', 'category', 'q', 'lowStock'], (q) => this.service.list(q));
  protected readonly ready = computed(() => {
    const s = this.list.state();
    return s.status === 'ready' ? s.page : null;
  });
  protected readonly filters = computed(() => this.list.query().filters);

  protected readonly categories = toSignal(
    inject(AdminCategoriesService).list().pipe(catchError(() => of<AdminCategory[]>([]))),
    { initialValue: [] as AdminCategory[] },
  );

  protected readonly paths = ADMIN_PATHS;
  protected readonly label = localized;
  protected readonly money = formatEgp;
  protected readonly low = LOW;

  /** تعديل المخزون السريع: المنتج المفتوح + القيمة */
  protected readonly stockFor = signal<AdminProduct | null>(null);
  protected readonly stockValue = signal('');

  protected categoryName(p: AdminProduct): string {
    return typeof p.category === 'object' && p.category ? localized(p.category.name) : '';
  }

  protected onSelect(key: string, e: Event): void {
    this.list.setFilters({ [key]: (e.target as HTMLSelectElement).value });
  }
  protected toggleLow(e: Event): void {
    this.list.setFilters({ lowStock: (e.target as HTMLInputElement).checked ? String(LOW) : '' });
  }

  protected openStock(p: AdminProduct): void {
    this.act.clearError();
    this.stockValue.set(String(p.stock));
    this.stockFor.set(p);
  }
  protected closeStock(): void { this.stockFor.set(null); }

  protected saveStock(): void {
    const p = this.stockFor();
    const n = Number(this.stockValue());
    if (!p) return;
    if (!Number.isInteger(n) || n < 0) { this.act.error.set('اكتب رقم صحيح (0 أو أكثر)'); return; }
    this.act.run('stock', this.service.setStock(p._id, { stock: n }), {
      ok: 'تم تحديث المخزون', toastError: false,
      done: () => { this.closeStock(); this.list.reload(); },
    });
  }
}
