import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { catchError, filter, map, of, startWith } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { CartService } from '../../../core/cart/cart.service';
import { UserNotificationsService } from '../../../core/notifications/user-notifications.service';
import { STORE_PATHS } from '../store-paths';
import { STORE_NAME } from '../../../core/config/store';
import { localized } from '../../../shared/utils/localized';
import { CatalogService } from '../catalog.service';
import { FITOUT_CTA, MAIN_LINKS, NAV_PATHS } from './navbar.config';

/**
 * الناف بار كامل في كمبوننت واحد:
 * الصف الأول (لوجو + روابط + بحث + حساب + سلة + زرار) والصف التاني (الأقسام).
 * الداتا (أقسام/اسم/لوجو) من CatalogService، والنصوص والمسارات من navbar.config.ts.
 */
@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Navbar {
  private readonly catalog = inject(CatalogService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** عدد المنتجات في السلة */
  protected readonly cartCount = inject(CartService).count;
  /** لوجو مربع/قريب من المربع: بنكتب اسم المتجر جنبه (لوجو عريض غالباً فيه الاسم أصلاً) */
  protected readonly logoCompact = signal(false);
  protected onLogoLoad(e: Event): void {
    const img = e.target as HTMLImageElement;
    if (img.naturalHeight > 0) this.logoCompact.set(img.naturalWidth / img.naturalHeight < 1.7);
  }
  protected readonly unread = inject(UserNotificationsService).unread;
  protected readonly notificationsPath = STORE_PATHS.accountNotifications;
  protected readonly isCustomer = computed(() => this.auth.isLoggedIn() && !this.auth.isStaff());

  protected readonly links = MAIN_LINKS;
  protected readonly cta = FITOUT_CTA;
  protected readonly cartPath = NAV_PATHS.cart;
  protected readonly categoryPath = NAV_PATHS.category;

  protected readonly menuOpen = signal(false);

  /** كلمة البحث الحالية (لو إحنا في صفحة البحث) عشان تفضل ظاهرة في الخانة */
  protected readonly currentQuery = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      startWith(null),
      map(() => {
        const tree = this.router.parseUrl(this.router.url);
        const onSearch = tree.root.children['primary']?.segments.map((s) => s.path).join('/') === NAV_PATHS.search.replace(/^\//, '');
        return onSearch ? String(tree.queryParams['q'] ?? '') : '';
      }),
    ),
    { initialValue: '' },
  );

  // لو نداء الباك فشل بنكمّل بقوايم فاضية بدل ما الصفحة تقع
  protected readonly categories = toSignal(this.catalog.navbarCategories().pipe(catchError(() => of([]))), { initialValue: [] });
  private readonly settings = toSignal(this.catalog.settings().pipe(catchError(() => of(null))), { initialValue: null });

  protected readonly storeName = computed(() => localized(this.settings()?.companyName, STORE_NAME));
  protected readonly logoUrl = computed(() => this.settings()?.logo?.url ?? null);

  protected readonly label = localized;

  /** أيقونة التبويب (favicon) = لوجو المتجر اللي الأدمن رفعه */
  private readonly faviconSync = effect(() => {
    const url = this.logoUrl();
    if (!url || typeof document === 'undefined') return;
    for (const rel of ['icon', 'apple-touch-icon']) {
      let link = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
      if (!link) { link = document.createElement('link'); link.rel = rel; document.head.appendChild(link); }
      link.removeAttribute('type');
      link.href = url;
    }
  });

  /** مسجّل دخول؟ يروح لحسابه، غير كده لصفحة الدخول */
  protected readonly accountPath = computed(() => (this.auth.isLoggedIn() ? NAV_PATHS.account : NAV_PATHS.login));
  protected readonly isEmployee = this.auth.isEmployee;
  protected readonly isStaff = this.auth.isStaff;
  protected readonly posPath = '/pos';
  protected readonly isAdmin = computed(() => this.auth.user()?.role === 'admin');
  protected readonly adminPath = NAV_PATHS.admin;
  protected readonly accountLabel = computed(() => (this.auth.isLoggedIn() ? 'حسابي' : 'تسجيل الدخول'));

  protected toggleMenu(): void { this.menuOpen.update((open) => !open); }
  protected closeMenu(): void { this.menuOpen.set(false); }

  protected search(event: Event, value: string): void {
    event.preventDefault();
    const q = value.trim();
    if (!q) return;
    this.closeMenu();
    void this.router.navigate([NAV_PATHS.search], { queryParams: { q } });
  }
}
