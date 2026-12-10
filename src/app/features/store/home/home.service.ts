import { Injectable, inject } from '@angular/core';
import { Observable, map, of, shareReplay } from 'rxjs';
import { ApiService } from '../../../core/api/api.service';
import { ApiResponse } from '../../../core/api/api-response';
import { Banner } from '../../../shared/models/banner';
import { Category } from '../../../shared/models/category';
import { Product } from '../../../shared/models/product';
import { StoreSettings } from '../../../shared/models/store-settings';
import { Sector } from '../../../shared/models/sector';
import { ProductsService } from '../products.service';
import { HERO_DEFAULT_AUTOPLAY_MS } from './hero/hero.config';
import { HOME_POOL_SIZE } from './home.config';
import { HomeData } from './home.models';

/**
 * داتا الصفحة الرئيسية. اللافتة وأي قسم تاني في الرئيسية بينادوا الدوال دي بس.
 * الباك بيجمّع كل حاجة في GET /api/home، فبنطلبه مرة واحدة والنتيجة بتتشارك بين الأقسام
 * (ولو فشل بيتعاد في الطلب الجاي).
 */
@Injectable({ providedIn: 'root' })
export class HomeService {
  private readonly api = inject(ApiService);
  private readonly products = inject(ProductsService);

  /** مجموعة منتجات حديثة ومتاحة، منها بنبني صفوف الرئيسية (مرة واحدة والنتيجة بتتشارك) */
  private readonly pool$ = this.products
    .list({ sort: 'newest', inStock: true, limit: HOME_POOL_SIZE })
    .pipe(map((res) => res.data), shareReplay({ bufferSize: 1, refCount: false }));

  private readonly home$ = this.api.get<ApiResponse<HomeData>>('/home').pipe(
    map((res) => res.data),
    shareReplay({ bufferSize: 1, refCount: false }),
  );

  /** أحدث المنتجات المتاحة (لحد HOME_POOL_SIZE) */
  pool(): Observable<Product[]> {
    return this.pool$;
  }

  /** إعدادات الموقع (واتساب، موبايل، ...) */
  settings(): Observable<StoreSettings> {
    return this.home$.pipe(map((home) => home.settings));
  }

  /** البانرات الشغّالة دلوقتي (مفعّلة، ليها صورة، وفي ميعادها) مرتبة */
  banners(): Observable<Banner[]> {
    return this.home$.pipe(map((home) => home.banners));
  }

  /** ملخص تقييمات المتجر وأحدث 6 (فاضي لو الباك مرجّعهمش) */
  reviews(): Observable<NonNullable<HomeData['reviews']> | null> {
    return this.home$.pipe(map((home) => home.reviews ?? null));
  }

  /** الأقسام المفعّلة مرتبة */
  categories(): Observable<Category[]> {
    return this.home$.pipe(map((home) => home.categories));
  }

  /** قطاعات المنشآت المفعّلة مرتبة */
  sectors(): Observable<Sector[]> {
    return this.home$.pipe(map((home) => home.sectors));
  }

  /** المنتجات المميزة (isFeatured) */
  featured(): Observable<Product[]> {
    return this.home$.pipe(map((home) => home.featured ?? []));
  }

  /** المنتجات اللي عليها خصم ساري */
  offers(): Observable<Product[]> {
    return this.home$.pipe(map((home) => home.offers));
  }

  /**
   * مدة ظهور كل صورة في اللافتة بالملي ثانية. الأدمن هيتحكم فيها من الداش بورد،
   * والباك لسه مفيهوش الحقل ده (محتاج يتضاف في SiteSettings)، فدلوقتي قيمة ثابتة.
   * بعد ما يتضاف: return this.api.get<ApiResponse<StoreSettings>>('/settings').pipe(map((r) => r.data.heroAutoplayMs));
   */
  heroAutoplayMs(): Observable<number> {
    return of(HERO_DEFAULT_AUTOPLAY_MS);
  }
}
