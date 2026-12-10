import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SALE_STATUS } from '../../../shared/constants/sale-status';
import { SaleListItem } from '../../../shared/models/sale';
import { formatDateTime } from '../../../shared/utils/date';
import { localized } from '../../../shared/utils/localized';
import { formatEgp } from '../../../shared/utils/money';
import { ADMIN_PATHS } from '../admin-paths';
import { PurgeButton } from '../shared/purge-button';

/** جدول مبيعات الفرع (للأدمن). showEmployee=false في صفحة موظف واحد. */
@Component({
  selector: 'adm-sales-table',
  imports: [RouterLink, PurgeButton],
  template: `
    <div class="adm-table-wrap">
      <table class="adm-table">
        <thead><tr><th>الرقم</th><th>الوقت</th>@if (showEmployee()) { <th>الموظف</th> }<th>المنتجات</th><th>العميل</th><th>الإجمالي</th><th>الحالة</th>@if (deletable()) { <th></th> }</tr></thead>
        <tbody>
          @for (s of items(); track s._id) {
            <tr>
              <td data-label="الرقم"><a class="adm-link" [routerLink]="paths.sale(s._id)" dir="ltr">{{ s.saleNumber }}</a></td>
              <td data-label="الوقت">{{ when(s.soldAt) }}</td>
              @if (showEmployee()) {
                <td data-label="الموظف">@if (s.employee) { <a class="adm-link" [routerLink]="paths.employee(s.employee)">{{ s.employeeName }}</a> } @else { {{ s.employeeName || '—' }} }</td>
              }
              <td data-label="المنتجات">{{ names(s) }}</td>
              <td data-label="العميل">{{ s.customer?.name || '—' }}</td>
              <td data-label="الإجمالي" class="adm-num">{{ money(s.total) }}@if (s.returnedTotal) { <br /><small class="adm-muted">مرتجع {{ money(s.returnedTotal) }}</small> }</td>
              <td data-label="الحالة"><span [class]="'adm-chip ' + status[s.status].tone">{{ status[s.status].label }}</span></td>
              @if (deletable()) { <td data-label=""><adm-purge path="/admin/sales" [id]="s._id" noun="عملية البيع" note="المخزون مش هيرجع." (deleted)="deleted.emit()" /></td> }
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SalesTable {
  readonly items = input.required<SaleListItem[]>();
  readonly showEmployee = input(true);
  readonly deletable = input(true);
  readonly deleted = output<void>();
  protected readonly paths = ADMIN_PATHS;
  protected readonly money = formatEgp;
  protected readonly when = formatDateTime;
  protected readonly status = SALE_STATUS;
  protected names(s: SaleListItem): string {
    const first = s.items.slice(0, 2).map((i) => `${localized(i.name)} ×${i.quantity}`).join('، ');
    return s.items.length > 2 ? `${first} +${s.items.length - 2}` : first;
  }
}
