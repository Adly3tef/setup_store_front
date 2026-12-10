import { Injectable, inject } from '@angular/core';
import { Observable, map, shareReplay } from 'rxjs';
import { ApiService } from '../../core/api/api.service';
import { ApiListResponse, ApiResponse } from '../../core/api/api-response';
import { Category } from '../../shared/models/category';
import { StoreSettings } from '../../shared/models/store-settings';

/**
 * مصدر داتا المتجر العامة من الباك (أقسام / إعدادات).
 * الكمبوننتات بتنادي الدوال دي بس. النتيجة بتتحفظ، فأكتر من كمبوننت (الناف بار والفوتر مثلاً)
 * يطلبوا نفس الداتا من غير ما نكرر النداء، ولو النداء فشل بيتعاد في الطلب الجاي.
 */
@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly api = inject(ApiService);

  private readonly navbarCategories$ = this.api
    .get<ApiListResponse<Category>>('/categories', { navbar: true })
    .pipe(map((res) => res.data), shareReplay({ bufferSize: 1, refCount: false }));

  private readonly categories$ = this.api
    .get<ApiListResponse<Category>>('/categories')
    .pipe(map((res) => res.data), shareReplay({ bufferSize: 1, refCount: false }));

  private readonly settings$ = this.api
    .get<ApiResponse<StoreSettings>>('/settings')
    .pipe(map((res) => res.data), shareReplay({ bufferSize: 1, refCount: false }));

  /** الأقسام المفعّلة اللي أدمن الموقع عايزها تظهر في الناف بار، مرتبة */
  navbarCategories(): Observable<Category[]> {
    return this.navbarCategories$;
  }

  /** كل الأقسام المفعّلة مرتبة (الباك مفيهوش GET /categories/:slug للزوار، فبندوّر على القسم بالـ slug هنا) */
  categories(): Observable<Category[]> {
    return this.categories$;
  }

  /** إعدادات الموقع (اسم الشركة، اللوجو، التواصل، ...) */
  settings(): Observable<StoreSettings> {
    return this.settings$;
  }
}
