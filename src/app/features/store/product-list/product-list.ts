import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { BehaviorSubject, Observable, catchError, combineLatest, distinctUntilChanged, map, of, startWith, switchMap, tap } from 'rxjs';
import { STORE_NAME } from '../../../core/config/store';
import { Product } from '../../../shared/models/product';
import { localized } from '../../../shared/utils/localized';
import { CatalogService } from '../catalog.service';
import { ProductCard } from '../product-card/product-card';
import { ProductsService } from '../products.service';
import { STORE_PATHS } from '../store-paths';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { DEFAULT_SORT, LIST_TEXT, ListKind, PRODUCTS_PAGE_SIZE, SORT_OPTIONS } from './product-list.config';
import { ListQuery, parseListQuery, sameQuery, toProductFilter } from './product-list.query';

type ListState =
  | { status: 'idle' } // بحث من غير كلمة: مفيش نداء
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; items: Product[]; total: number; pages: number };

/**
 * صفحة قايمة المنتجات: نفس الكمبوننت لـ /store و /category/:slug و /offers و /search (النوع من data.kind في الراوت).
 * كل الحالة (صفحة، ترتيب، فلاتر) في الرابط. الداتا من ProductsService، والنصوص في product-list.config.ts.
 */
@Component({
  selector: 'app-product-list',
  imports: [RouterLink, RouterLinkActive, ProductCard, Pagination],
  templateUrl: './product-list.html',
  styleUrl: './product-list.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductList {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly products = inject(ProductsService);
  private readonly catalog = inject(CatalogService);
  private readonly titleService = inject(Title);

  private readonly kind = this.route.snapshot.data['kind'] as ListKind;

  protected readonly text = LIST_TEXT;
  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly storePath = STORE_PATHS.store;
  protected readonly categoryPath = STORE_PATHS.category;
  protected readonly label = localized;
  protected readonly placeholders = Array.from({ length: PRODUCTS_PAGE_SIZE });
  protected readonly showCategories = this.kind === 'all' || this.kind === 'category';

  // ===== الحالة من الرابط =====
  private readonly query$: Observable<ListQuery> = combineLatest([this.route.paramMap, this.route.queryParamMap]).pipe(
    map(([params, qp]) => parseListQuery(this.kind, params.get('slug'), qp)),
    distinctUntilChanged(sameQuery),
  );
  protected readonly query = toSignal(this.query$, {
    initialValue: parseListQuery(this.kind, this.route.snapshot.paramMap.get('slug'), this.route.snapshot.queryParamMap),
  });

  // ===== الأقسام (للعنوان وللقايمة الجانبية) =====
  /** null = لسه بيتحمّل أو فشل */
  private readonly categories = toSignal(this.catalog.categories().pipe(catchError(() => of(null))), { initialValue: null });
  protected readonly sidebarCategories = computed(() => this.categories() ?? []);
  private readonly category = computed(() => this.categories()?.find((c) => c.slug === this.query().slug) ?? null);
  protected readonly notFound = computed(() => this.kind === 'category' && this.categories() !== null && !this.category());

  protected readonly heading = computed(() => {
    const q = this.query();
    switch (this.kind) {
      case 'offers': return LIST_TEXT.offers;
      case 'featured': return LIST_TEXT.featured;
      case 'search': return q.q ? LIST_TEXT.searchTitle(q.q) : 'البحث';
      case 'category':
        if (this.category()) return localized(this.category()!.name);
        return this.notFound() ? LIST_TEXT.categoryNotFound : LIST_TEXT.fallbackCategoryTitle;
      default: return LIST_TEXT.all;
    }
  });
  protected readonly description = computed(() => (this.kind === 'category' ? localized(this.category()?.description) : ''));

  // ===== نداء الباك =====
  private readonly reload$ = new BehaviorSubject<void>(undefined);

  protected readonly state = toSignal<ListState, ListState>(
    combineLatest([toObservable(this.query), this.reload$]).pipe(switchMap(([q]) => this.load(q))),
    { initialValue: { status: 'loading' } },
  );
  protected readonly ready = computed(() => {
    const s = this.state();
    return s.status === 'ready' ? s : null;
  });

  // ===== الفلاتر =====
  protected readonly priceError = signal<string | null>(null);
  protected readonly filtersOpen = signal(false);
  protected readonly hasFilters = computed(() => {
    const q = this.query();
    return q.inStock || q.minPrice !== null || q.maxPrice !== null;
  });

  /** الفلاتر المفعّلة كشارات تتشال بضغطة (توصية Baymard) */
  protected readonly chips = computed(() => {
    const q = this.query();
    const out: { key: string; label: string; remove: () => void }[] = [];
    if (q.minPrice !== null || q.maxPrice !== null) {
      const label = q.minPrice !== null && q.maxPrice !== null ? `السعر: ${q.minPrice} – ${q.maxPrice} ج.م`
        : q.minPrice !== null ? `السعر: من ${q.minPrice} ج.م` : `السعر: لحد ${q.maxPrice} ج.م`;
      out.push({ key: 'price', label, remove: () => this.navigate({ minPrice: null, maxPrice: null }) });
    }
    if (q.inStock) out.push({ key: 'stock', label: 'المتوفر فقط', remove: () => this.navigate({ inStock: null }) });
    return out;
  });

  constructor() {
    effect(() => this.titleService.setTitle(`${this.heading()} | ${STORE_NAME}`));
  }

  private load(q: ListQuery): Observable<ListState> {
    if (this.kind === 'search' && !q.q) return of({ status: 'idle' });

    return this.products.list(toProductFilter(q)).pipe(
      tap((res) => {
        // صفحة أكبر من آخر صفحة (رابط قديم): نروّح لآخر صفحة
        if (!res.data.length && q.page > 1 && res.meta.pages >= 1) this.navigate({ page: res.meta.pages }, true);
      }),
      map((res): ListState => ({ status: 'ready', items: res.data, total: res.meta.total, pages: res.meta.pages })),
      catchError(() => of<ListState>({ status: 'error' })),
      startWith<ListState>({ status: 'loading' }),
    );
  }

  protected retry(): void { this.reload$.next(); }
  protected toggleFilters(): void { this.filtersOpen.update((open) => !open); }

  // ===== تغيير الفلاتر (بيتحوّل لرابط جديد والصفحة بترجع لـ 1) =====
  protected setSort(value: string): void {
    this.navigate({ sort: value === DEFAULT_SORT ? null : value });
  }

  protected setInStock(checked: boolean): void {
    this.navigate({ inStock: checked ? 'true' : null });
  }

  protected applyPrice(event: Event, min: string, max: string): void {
    event.preventDefault();
    const lo = min.trim() === '' ? null : Number(min);
    const hi = max.trim() === '' ? null : Number(max);

    if ([lo, hi].some((n) => n !== null && (!Number.isFinite(n) || n < 0))) return void this.priceError.set(LIST_TEXT.priceInvalid);
    if (lo !== null && hi !== null && lo > hi) return void this.priceError.set(LIST_TEXT.priceOrder);

    this.priceError.set(null);
    this.navigate({ minPrice: lo, maxPrice: hi });
  }

  protected clearFilters(): void {
    this.priceError.set(null);
    this.navigate({ inStock: null, minPrice: null, maxPrice: null });
  }

  /** بيحدّث باراميترات الرابط (null = يتشال). أي تغيير بيرجّع الصفحة لـ 1 إلا لو بعتنا page بنفسنا. */
  private navigate(patch: Record<string, string | number | null>, replaceUrl = false): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: null, ...patch },
      queryParamsHandling: 'merge',
      replaceUrl,
    });
  }
}
