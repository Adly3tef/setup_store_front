import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { STORE_PATHS } from '../../store-paths';

/** إطار صفحات حسابي: قايمة جانبية (بياناتي، طلباتي، خروج) والصفحة جنبها. */
@Component({
  selector: 'app-account-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './account-layout.html',
  styleUrl: './account-layout.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountLayout {
  private readonly auth = inject(AuthService);

  private readonly allLinks = [
    { label: 'بياناتي', path: STORE_PATHS.account, exact: true },
    { label: 'طلباتي', path: STORE_PATHS.accountOrders, exact: false, customerOnly: true },
    { label: 'طلبات التجهيز', path: STORE_PATHS.accountFitout, exact: false, customerOnly: true },
    { label: 'إشعاراتي', path: STORE_PATHS.accountNotifications, exact: false, customerOnly: true },
    { label: 'ادعُ صحابك', path: STORE_PATHS.accountReferrals, exact: false, customerOnly: true },
  ] as const;

  /** الطلبات والتجهيز والإحالات للعملاء بس (الباك بيمنع الأدمن والموظف) */
  protected readonly links = computed(() => this.allLinks.filter((l) => !('customerOnly' in l) || this.auth.user()?.role === 'customer'));

  protected logout(): void { this.auth.logout(); }
}
