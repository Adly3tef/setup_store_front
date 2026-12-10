import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { PurgeService } from './purge.service';
import { ActionRunner } from './action-runner';
import { ConfirmDialog } from './confirm-dialog';

const ALL_WORD = 'حذف الكل';

/**
 * زرار حذف نهائي + نافذة تأكيد.
 *  - mode="one": تأكيد عادي (زرار صغير للصف).
 *  - mode="all": لازم المستخدم يكتب «حذف الكل».
 * <adm-purge mode="one" path="/admin/orders" [id]="o._id" noun="الطلب" (deleted)="list.reload()" />
 */
@Component({
  selector: 'adm-purge',
  imports: [ConfirmDialog],
  template: `
    <button type="button" class="adm-btn danger" [class.sm]="mode() === 'one'" [attr.aria-label]="label()" (click)="open.set(true)">
      {{ mode() === 'one' ? 'حذف' : (buttonText() || 'حذف الكل') }}
    </button>
    <adm-confirm
      [open]="open()"
      [title]="mode() === 'one' ? 'حذف ' + noun() + '؟' : 'حذف كل ' + plural() + '؟'"
      [message]="warning()"
      tone="danger"
      [confirmLabel]="mode() === 'one' ? 'احذف نهائيًا' : 'احذف الكل نهائيًا'"
      [reasonLabel]="mode() === 'all' ? 'اكتب «' + word + '» للتأكيد' : ''"
      [reasonRequired]="mode() === 'all'"
      [busy]="!!act.busy()"
      [error]="act.error()"
      (confirmed)="confirm($event)"
      (closed)="close()" />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PurgeButton {
  private readonly purge = inject(PurgeService);
  protected readonly act = new ActionRunner();
  protected readonly word = ALL_WORD;

  readonly mode = input<'one' | 'all'>('one');
  /** مسار الباك، مثلاً /admin/orders */
  readonly path = input.required<string>();
  readonly id = input('');
  /** جزء بعد الـ id في المسار، مثلاً /permanent */
  readonly suffix = input('');
  /** "الطلب" / "عملية البيع"... */
  readonly noun = input('العنصر');
  /** جمع: "الطلبات" */
  readonly plural = input('العناصر');
  readonly buttonText = input('');
  /** تنبيه إضافي بيتضاف على التحذير الأساسي */
  readonly note = input('');
  readonly deleted = output<void>();
  protected readonly open = signal(false);

  protected label(): string { return this.mode() === 'one' ? `حذف ${this.noun()}` : `حذف كل ${this.plural()}`; }
  protected warning(): string {
    return `الحذف نهائي ومفيش رجوع فيه. ${this.note()}`.trim();
  }
  protected close(): void { this.open.set(false); this.act.clearError(); }

  protected confirm(typed: string): void {
    if (this.mode() === 'all' && typed !== ALL_WORD) { this.act.error.set(`اكتب «${ALL_WORD}» بالظبط`); return; }
    const req$ = this.mode() === 'one' ? this.purge.one(this.path(), this.id(), this.suffix()) : this.purge.all(this.path());
    this.act.run('purge', req$, {
      ok: this.mode() === 'one' ? 'اتحذف' : 'اتحذف الكل',
      toastError: false,
      done: () => { this.open.set(false); this.deleted.emit(); },
    });
  }
}
