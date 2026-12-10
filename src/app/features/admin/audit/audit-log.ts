import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { formatDateTime } from '../../../shared/utils/date';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { AdminSettingsService } from '../admin-settings.service';
import { listResource } from '../shared/list-state';
import { PageHeader } from '../shared/page-header';
import { PurgeButton } from '../shared/purge-button';
import { StateBox } from '../shared/state-box';
import { describeAudit, friendlyValues, ROLE_LABEL } from './audit-describe';

const MODULES: [string, string][] = [
  ['orders', 'الطلبات'], ['fitout-requests', 'طلبات التجهيز'], ['quotations', 'عروض الأسعار'], ['products', 'المنتجات'],
  ['categories', 'الأقسام'], ['sectors', 'القطاعات'], ['banners', 'البانرات'], ['coupons', 'الكوبونات'],
  ['users', 'العملاء'], ['settings', 'الإعدادات'], ['employee', 'الموظفين'], ['sales', 'المبيعات'], ['reviews', 'التقييمات'],
];
const METHODS: Record<string, string> = { POST: 'إضافة', PUT: 'تعديل', PATCH: 'تعديل', DELETE: 'حذف' };
const TONES: Record<string, string> = { POST: 'good', PUT: 'warn', PATCH: 'warn', DELETE: 'bad' };

/** سجل عمليات الأدمن (للمراجعة فقط). فلاتر: الموديول، النوع، من/إلى. */
@Component({
  selector: 'adm-audit-log',
  imports: [Pagination, PageHeader, StateBox, PurgeButton],
  templateUrl: './audit-log.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuditLog {
  private readonly service = inject(AdminSettingsService);
  protected readonly list = listResource(['module', 'method', 'actorRole', 'entityId', 'from', 'to'], (q) => this.service.auditLogs(q));
  protected readonly ready = computed(() => {
    const s = this.list.state();
    return s.status === 'ready' ? s.page : null;
  });
  protected readonly filters = computed(() => this.list.query().filters);
  protected readonly open = signal<string | null>(null);
  protected readonly when = formatDateTime;
  protected readonly methods = METHODS;
  protected readonly modules = MODULES;
  private readonly moduleNames = new Map(MODULES);
  protected moduleLabel(key?: string | null): string { return key ? (this.moduleNames.get(key) ?? key) : ''; }
  protected readonly tones = TONES;
  protected readonly describe = describeAudit;
  protected readonly friendly = friendlyValues;
  protected readonly roles = ROLE_LABEL;

  protected set(key: string, e: Event): void { this.list.setFilters({ [key]: (e.target as HTMLInputElement | HTMLSelectElement).value.trim() }); }
  protected toggle(id: string): void { this.open.update((o) => (o === id ? null : id)); }
  protected json(v: unknown): string { return JSON.stringify(v, null, 2); }
}
