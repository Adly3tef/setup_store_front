import { ChangeDetectionStrategy, Component, computed, effect, inject, linkedSignal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BehaviorSubject, Observable, catchError, combineLatest, distinctUntilChanged, map, of, startWith, switchMap } from 'rxjs';
import { STORE_NAME } from '../../../core/config/store';
import { Product } from '../../../shared/models/product';
import { LocalizedText } from '../../../shared/models/localized-text';
import { localized } from '../../../shared/utils/localized';
import { discountPercent, formatEgp } from '../../../shared/utils/money';
import { CatalogService } from '../catalog.service';
import { AddToCart } from '../add-to-cart/add-to-cart';
import { ProductCard } from '../product-card/product-card';
import { QuantityStepper } from '../quantity-stepper/quantity-stepper';
import { ProductsService } from '../products.service';
import { STORE_PATHS } from '../store-paths';
import { DEFAULT_MAX_QTY, DETAILS_TEXT, LOW_STOCK_THRESHOLD, RELATED_LIMIT, UNIT_LABELS } from './product-details.config';
import { ProductGallery } from './gallery/gallery';

type DetailsState =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'error' }
  | { status: 'ready'; product: Product };

/**
 * صفحة المنتج /product/:slug: معرض صور، سعر وخصم، مخزون، كمية وإضافة للسلة، مواصفات، قطاعات ومنتجات مشابهة.
 * الداتا من ProductsService (GET /products/:slug)، والنصوص في product-details.config.ts.
 */
@Component({
  selector: 'app-product-details',
  imports: [RouterLink, ProductGallery, AddToCart, ProductCard, QuantityStepper],
  templateUrl: './product-details.html',
  styleUrl: './product-details.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductDetails {
  private readonly route = inject(ActivatedRoute);
  private readonly products = inject(ProductsService);
  private readonly titleService = inject(Title);
  private readonly catalog = inject(CatalogService);

  protected readonly text = DETAILS_TEXT;
  protected readonly homePath = STORE_PATHS.home;
  protected readonly storePath = STORE_PATHS.store;
  protected readonly categoryPath = STORE_PATHS.category;
  protected readonly fitoutPath = STORE_PATHS.fitout;
  protected readonly label = localized;
  protected readonly termsPath = STORE_PATHS.terms;
  protected readonly contactPath = STORE_PATHS.contact;

  /** مصاريف الشحن من إعدادات الموقع (بالقرش). null لو لسه بيتحمّل أو فشل، فالسطر بيتخفى. */
  private readonly settings = toSignal(this.catalog.settings().pipe(catchError(() => of(null))), { initialValue: null });
  protected readonly shipping = computed(() => {
    const fee = this.settings()?.shippingFee;
    if (fee == null) return null;
    return fee > 0 ? `مصاريف الشحن ${formatEgp(fee)}` : 'شحن مجاني';
  });

  // ===== تحميل المنتج (بيتعاد لما الـ slug يتغيّر أو "إعادة المحاولة") =====
  private readonly reload$ = new BehaviorSubject<void>(undefined);

  protected readonly state = toSignal<DetailsState, DetailsState>(
    combineLatest([this.route.paramMap.pipe(map((p) => p.get('slug') ?? ''), distinctUntilChanged()), this.reload$]).pipe(
      switchMap(([slug]) => this.load(slug)),
    ),
    { initialValue: { status: 'loading' } },
  );

  protected readonly product = computed(() => {
    const s = this.state();
    return s.status === 'ready' ? s.product : null;
  });

  // ===== السعر والمخزون =====
  protected readonly name = computed(() => localized(this.product()?.name));
  private readonly current = computed(() => {
    const p = this.product();
    return p ? (p.effectivePrice ?? p.price) : 0;
  });
  protected readonly price = computed(() => formatEgp(this.current()));
  protected readonly percent = computed(() => {
    const p = this.product();
    return p ? discountPercent(p.price, this.current()) : 0;
  });
  protected readonly oldPrice = computed(() => (this.percent() > 0 ? formatEgp(this.product()!.price) : null));

  protected readonly inStock = computed(() => {
    const p = this.product();
    return p ? (p.inStock ?? p.stock > 0) : false;
  });
  protected readonly lowStock = computed(() => this.inStock() && (this.product()?.stock ?? 0) <= LOW_STOCK_THRESHOLD);
  protected readonly stockNote = computed(() => {
    if (!this.inStock()) return DETAILS_TEXT.outOfStock;
    return this.lowStock() ? DETAILS_TEXT.lowStock(this.product()!.stock) : DETAILS_TEXT.inStock;
  });

  /** أكبر كمية ينفع تتطلب: نفس قاعدة الباك (الأقل بين المخزون والحد الأقصى للطلب) */
  protected readonly maxQty = computed(() => {
    const p = this.product();
    return p ? Math.max(1, Math.min(p.stock, p.maxQtyPerOrder ?? DEFAULT_MAX_QTY)) : 1;
  });
  /** الكمية المختارة (بترجع لـ 1 لما المنتج يتغيّر) */
  protected readonly quantity = linkedSignal<Product | null, number>({ source: this.product, computation: () => 1 });

  // ===== تفاصيل =====
  protected readonly description = computed(() => localized(this.product()?.description));
  protected readonly dimensions = computed(() => {
    const d = this.product()?.dimensions;
    if (!d) return null;
    const parts = [d.length, d.width, d.height].filter((n): n is number => typeof n === 'number' && n > 0);
    return parts.length ? { values: parts.join(' × '), unit: UNIT_LABELS[d.unit ?? 'cm'] } : null;
  });
  protected readonly specs = computed(() => (this.product()?.specifications ?? []).filter((s) => localized(s.label) && localized(s.value)));
  protected readonly materials = computed(() => this.texts(this.product()?.materials));
  protected readonly finishes = computed(() => this.texts(this.product()?.finishes));
  protected readonly components = computed(() => this.texts(this.product()?.components));
  protected readonly sectors = computed(() => this.product()?.sectors ?? []);
  protected readonly hasDetails = computed(() => !!(this.dimensions() || this.specs().length || this.materials().length || this.finishes().length));

  // ===== منتجات مشابهة (من نفس القسم، من غير المنتج نفسه) =====
  private readonly relatedAll = toSignal(
    toObservable(computed(() => this.product()?.category?.slug ?? null)).pipe(
      switchMap((slug) =>
        slug
          ? this.products.list({ category: slug, limit: RELATED_LIMIT + 1 }).pipe(map((r) => r.data), catchError(() => of<Product[]>([])))
          : of<Product[]>([]),
      ),
    ),
    { initialValue: [] as Product[] },
  );
  protected readonly related = computed(() => this.relatedAll().filter((p) => p._id !== this.product()?._id).slice(0, RELATED_LIMIT));

  constructor() {
    effect(() => {
      const s = this.state();
      const title = s.status === 'ready' ? localized(s.product.name) : s.status === 'notFound' ? 'المنتج غير موجود' : '';
      this.titleService.setTitle(title ? `${title} | ${STORE_NAME}` : STORE_NAME);
    });
  }

  private load(slug: string): Observable<DetailsState> {
    return this.products.bySlug(slug).pipe(
      map((product): DetailsState => ({ status: 'ready', product })),
      catchError((err: unknown) => of<DetailsState>({ status: err instanceof HttpErrorResponse && err.status === 404 ? 'notFound' : 'error' })),
      startWith<DetailsState>({ status: 'loading' }),
    );
  }

  private texts(list: LocalizedText[] | undefined): string[] {
    return (list ?? []).map((t) => localized(t)).filter(Boolean);
  }

  protected retry(): void { this.reload$.next(); }
}
