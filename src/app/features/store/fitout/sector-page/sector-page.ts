import { ImgPipe } from '../../../../shared/pipes/img.pipe';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BehaviorSubject, Observable, catchError, combineLatest, distinctUntilChanged, finalize, map, of, startWith, switchMap, tap } from 'rxjs';
import { PageMeta } from '../../../../core/api/api-response';
import { parseApiError } from '../../../../core/api/api-error';
import { AuthService } from '../../../../core/auth/auth.service';
import { STORE_NAME } from '../../../../core/config/store';
import { Product } from '../../../../shared/models/product';
import { SectorWithForm } from '../../../../shared/models/sector';
import { localized } from '../../../../shared/utils/localized';
import { Pagination } from '../../../../shared/ui/pagination/pagination';
import { ProductCard } from '../../product-card/product-card';
import { ProductsService } from '../../products.service';
import { STORE_PATHS } from '../../store-paths';
import { HOW_IT_WORKS, SECTOR_PAGE } from '../fitout.config';
import { FitoutService } from '../fitout.service';

const PAGE_SIZE = 8;

type SectorState = { status: 'loading' } | { status: 'notFound' } | { status: 'error' } | { status: 'ready'; sector: SectorWithForm };
type ProductsState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; products: Product[]; meta: PageMeta };

/**
 * /fitout/:slug: وصف القطاع، زرار "ابدأ طلب تجهيز" (بينشئ مسودة ويوديك للفورم)،
 * والمنتجات المرتبطة بالقطاع (GET /products?sector=slug) بترقيم صفحات في الرابط.
 */
@Component({
  selector: 'app-sector-page',
  imports: [ImgPipe, RouterLink, ProductCard, Pagination],
  templateUrl: './sector-page.html',
  styleUrl: './sector-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SectorPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fitout = inject(FitoutService);
  private readonly productsApi = inject(ProductsService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly title = inject(Title);

  protected readonly text = SECTOR_PAGE;
  protected readonly steps = HOW_IT_WORKS;
  protected readonly label = localized;
  protected readonly base = STORE_PATHS.fitout;
  protected readonly loggedIn = this.auth.isLoggedIn;

  private readonly reload$ = new BehaviorSubject<void>(undefined);
  private readonly slug$ = this.route.paramMap.pipe(map((p) => p.get('slug') ?? ''), distinctUntilChanged());

  protected readonly state = toSignal<SectorState, SectorState>(
    combineLatest([this.slug$, this.reload$]).pipe(switchMap(([slug]) => this.loadSector(slug))),
    { initialValue: { status: 'loading' } },
  );
  protected readonly sector = computed(() => {
    const s = this.state();
    return s.status === 'ready' ? s.sector : null;
  });

  private readonly page$ = this.route.queryParamMap.pipe(
    map((p) => { const n = Number(p.get('page')); return Number.isInteger(n) && n >= 1 ? n : 1; }),
    distinctUntilChanged(),
  );
  protected readonly page = toSignal(this.page$, { initialValue: 1 });

  protected readonly products = toSignal<ProductsState, ProductsState>(
    combineLatest([this.slug$, this.page$]).pipe(switchMap(([slug, page]) => this.loadProducts(slug, page))),
    { initialValue: { status: 'loading' } },
  );
  protected readonly ready = computed(() => {
    const p = this.products();
    return p.status === 'ready' ? p : null;
  });

  protected readonly starting = signal(false);
  protected readonly startError = signal<string | null>(null);

  protected retry(): void { this.reload$.next(); }

  /** مسجّل دخول؟ ننشئ مسودة ونفتح الفورم. غير كده نوديه لتسجيل الدخول ويرجع هنا. */
  protected start(): void {
    const sector = this.sector();
    if (!sector || this.starting()) return;
    if (!this.auth.isLoggedIn()) {
      void this.router.navigate([STORE_PATHS.login], { queryParams: { returnUrl: `${STORE_PATHS.fitout}/${sector.slug}` } });
      return;
    }
    this.starting.set(true);
    this.startError.set(null);
    this.fitout.createDraft(sector.slug).pipe(finalize(() => this.starting.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (draft) => void this.router.navigate([STORE_PATHS.fitoutRequest, draft._id]),
      error: (err: unknown) => {
        const api = parseApiError(err);
        this.startError.set(api?.status === 409 ? SECTOR_PAGE.draftsLimit : SECTOR_PAGE.startError);
      },
    });
  }

  private loadSector(slug: string): Observable<SectorState> {
    return this.fitout.sector(slug).pipe(
      tap((sector) => this.title.setTitle(`${localized(sector.name)} | ${STORE_NAME}`)),
      map((sector): SectorState => ({ status: 'ready', sector })),
      catchError((err: unknown) => of<SectorState>({ status: err instanceof HttpErrorResponse && (err.status === 404 || err.status === 400) ? 'notFound' : 'error' })),
      startWith<SectorState>({ status: 'loading' }),
    );
  }

  private loadProducts(slug: string, page: number): Observable<ProductsState> {
    return this.productsApi.list({ sector: slug, page, limit: PAGE_SIZE }).pipe(
      map((res): ProductsState => ({ status: 'ready', products: res.data, meta: res.meta })),
      catchError(() => of<ProductsState>({ status: 'error' })),
      startWith<ProductsState>({ status: 'loading' }),
    );
  }
}
