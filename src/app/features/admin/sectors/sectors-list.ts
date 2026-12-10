import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { localized } from '../../../shared/utils/localized';
import { ADMIN_PATHS } from '../admin-paths';
import { AdminSectorsService } from '../admin-sectors.service';
import { AdminSector } from '../admin.models';
import { ActionRunner, apiMessage } from '../shared/action-runner';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { PageHeader } from '../shared/page-header';
import { StateBox } from '../shared/state-box';
import { ToastService } from '../shared/toast.service';

/** قايمة القطاعات: ترتيب بالأسهم، وتفعيل/إخفاء، وحذف. التعديل (والفورم) في صفحة القطاع. */
@Component({
  selector: 'adm-sectors-list',
  imports: [RouterLink, PageHeader, StateBox, ConfirmDialog],
  templateUrl: './sectors-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SectorsList {
  private readonly service = inject(AdminSectorsService);
  private readonly toast = inject(ToastService);
  protected readonly act = new ActionRunner();
  protected readonly paths = ADMIN_PATHS;
  protected readonly label = localized;

  protected readonly items = signal<AdminSector[] | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly deleting = signal<AdminSector | null>(null);

  constructor() { this.load(); }

  protected load(): void {
    this.loadError.set(null);
    this.service.list().subscribe({
      next: (l) => this.items.set(l),
      error: (e: unknown) => (this.items() ? this.toast.error(apiMessage(e)) : this.loadError.set(apiMessage(e))),
    });
  }

  protected move(index: number, dir: -1 | 1): void {
    const list = [...(this.items() ?? [])];
    const to = index + dir;
    if (to < 0 || to >= list.length || this.act.busy()) return;
    [list[index], list[to]] = [list[to], list[index]];
    const renumbered = list.map((s, i) => ({ ...s, sortOrder: i }));
    const previous = this.items();
    this.items.set(renumbered);
    this.act.run('reorder', this.service.reorder(renumbered.map((s) => ({ id: s._id, sortOrder: s.sortOrder }))), { failed: () => this.items.set(previous) });
  }

  protected toggle(s: AdminSector): void {
    this.act.run('toggle', this.service.update(s._id, { isActive: !s.isActive }), {
      ok: s.isActive ? 'تم إخفاء القطاع' : 'تم إظهار القطاع',
      done: (r) => this.items.update((l) => (l ?? []).map((x) => (x._id === s._id ? { ...x, isActive: r.isActive } : x))),
    });
  }

  protected askDelete(s: AdminSector): void { this.act.clearError(); this.deleting.set(s); }
  protected confirmDelete(): void {
    const s = this.deleting();
    if (!s) return;
    this.act.run('delete', this.service.remove(s._id), {
      ok: 'تم حذف القطاع', toastError: false,
      done: () => { this.items.update((l) => (l ?? []).filter((x) => x._id !== s._id)); this.deleting.set(null); },
    });
  }
}
