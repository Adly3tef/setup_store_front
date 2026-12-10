import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, timer } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AdminAlerts } from '../admin-alerts';
import { ADMIN_PATHS } from '../admin-paths';
import { AuthService } from '../../../core/auth/auth.service';
import { STORE_NAME } from '../../../core/config/store';
import { ToastHost } from '../shared/toast-host';
import { ADMIN_NAV, AdminNavItem } from '../admin.nav';

/**
 * إطار لوحة التحكم: شريط جانبي (درج على الموبايل) + شريط علوي + المحتوى.
 * ViewEncapsulation.None لأن ستايل كل شاشات الأدمن (.adm-*) متعرّف هنا مرة واحدة،
 * وكله بـ prefix "adm-" عشان مايتعارضش مع ستايل المتجر.
 */
@Component({
  selector: 'app-admin-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ToastHost],
  templateUrl: './admin-shell.html',
  styleUrl: './admin-shell.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminShell {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  private readonly data = inject(ActivatedRoute).snapshot.data as { nav?: readonly AdminNavItem[]; area?: string; home?: string };
  /** نفس الإطار بيخدم الأدمن (الافتراضي) ونقطة البيع (data: { nav, area, home } في الـ route) */
  protected readonly nav = this.data.nav ?? ADMIN_NAV;
  protected readonly area = this.data.area ?? 'لوحة التحكم';
  protected readonly home = this.data.home ?? '/admin';
  protected readonly storeName = STORE_NAME;
  protected readonly userName = computed(() => this.auth.user()?.name ?? '');
  protected readonly drawer = signal(false);
  /** الجرس للأدمن بس (نقطة البيع بتمرّر nav خاصة بيها) */
  protected readonly showBell = !this.data.nav;
  protected readonly alerts = inject(AdminAlerts);
  protected readonly notificationsPath = ADMIN_PATHS.notifications;

  constructor() {
    if (this.showBell) timer(0, 60_000).pipe(takeUntilDestroyed()).subscribe(() => this.alerts.refresh());
    // الدرج بيتقفل لما نتنقل لصفحة تانية
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => this.drawer.set(false));
  }

  protected toggle(): void { this.drawer.update((v) => !v); }
  protected logout(): void { this.auth.logout(); }
}
