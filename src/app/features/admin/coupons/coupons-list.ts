import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatDate } from '../../../shared/utils/date';
import { formatEgp } from '../../../shared/utils/money';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { ADMIN_PATHS } from '../admin-paths';
import { AdminCouponsService } from '../admin-coupons.service';
import { AdminCoupon } from '../admin.models';
import { listResource } from '../shared/list-state';
import { PageHeader } from '../shared/page-header';
import { SearchBox } from '../shared/search-box';
import { StateBox } from '../shared/state-box';
import { COUPON_STATUS_LABELS, COUPON_STATUS_TONE } from './coupon-config';

/** قايمة الكوبونات: بحث بالكود وفلتر مفعّل/متوقف. */
@Component({
  selector: 'adm-coupons-list',
  imports: [RouterLink, Pagination, PageHeader, SearchBox, StateBox],
  templateUrl: './coupons-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CouponsList {
  private readonly service = inject(AdminCouponsService);
  protected readonly list = listResource(['q', 'isActive', 'source'], (q) => this.service.list(q));
  protected readonly ready = computed(() => {
    const s = this.list.state();
    return s.status === 'ready' ? s.page : null;
  });
  protected readonly filters = computed(() => this.list.query().filters);
  protected readonly paths = ADMIN_PATHS;
  protected readonly labels = COUPON_STATUS_LABELS;
  protected readonly tones = COUPON_STATUS_TONE;
  protected readonly day = formatDate;
  protected readonly money = formatEgp;

  protected discount(c: AdminCoupon): string {
    return c.discountType === 'percentage' ? `${c.discountValue}%` : formatEgp(c.discountValue);
  }
  protected usage(c: AdminCoupon): string {
    return c.maxUses == null ? `${c.usedCount} (بلا حد)` : `${c.usedCount} / ${c.maxUses}`;
  }
  protected onSource(e: Event): void { this.list.setFilters({ source: (e.target as HTMLSelectElement).value }); }
  protected onActive(e: Event): void { this.list.setFilters({ isActive: (e.target as HTMLSelectElement).value }); }
}
