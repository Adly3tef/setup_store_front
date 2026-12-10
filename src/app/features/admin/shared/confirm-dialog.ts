import { ChangeDetectionStrategy, Component, ElementRef, effect, input, output, signal, viewChild } from '@angular/core';

/**
 * نافذة تأكيد (dialog أصلي: Esc بيقفلها والفوكس محبوس جواها).
 * بتطلع بـ open=true. لو reasonLabel موجود بتطلب سبب (إجباري لو reasonRequired).
 * <adm-confirm [open]="x()" title="..." (confirmed)="do($event)" (closed)="x.set(false)" />
 */
@Component({
  selector: 'adm-confirm',
  template: `
    <dialog #dlg class="adm-dialog" (cancel)="$event.preventDefault(); close()" (click)="onBackdrop($event)">
      @if (open()) {
        <form (submit)="submit($event)">
          <h2>{{ title() }}</h2>
          @if (message()) { <p class="adm-muted">{{ message() }}</p> }
          <ng-content />
          @if (reasonLabel()) {
            <label class="adm-field">
              <span>{{ reasonLabel() }}</span>
              <textarea rows="3" maxlength="300" [value]="reason()" (input)="reason.set($any($event.target).value)"></textarea>
            </label>
          }
          @if (error()) { <p class="adm-error" role="alert">{{ error() }}</p> }
          <div class="adm-actions">
            <button type="button" class="adm-btn" (click)="close()" [disabled]="busy()">رجوع</button>
            <button type="submit" class="adm-btn" [class.primary]="tone() === 'primary'" [class.danger]="tone() === 'danger'" [disabled]="busy() || !valid()">
              {{ busy() ? 'جاري التنفيذ...' : confirmLabel() }}
            </button>
          </div>
        </form>
      }
    </dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialog {
  readonly open = input.required<boolean>();
  readonly title = input.required<string>();
  readonly message = input('');
  readonly confirmLabel = input('تأكيد');
  readonly tone = input<'primary' | 'danger'>('primary');
  readonly reasonLabel = input('');
  readonly reasonRequired = input(false);
  readonly busy = input(false);
  readonly error = input<string | null>(null);

  readonly confirmed = output<string>();
  readonly closed = output<void>();

  protected readonly reason = signal('');
  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  protected readonly valid = () => !this.reasonRequired() || this.reason().trim().length >= 2;

  constructor() {
    effect(() => {
      const el = this.dlg().nativeElement;
      if (this.open()) {
        this.reason.set('');
        if (!el.open) el.showModal();
      } else if (el.open) {
        el.close();
      }
    });
  }

  protected close(): void { if (!this.busy()) this.closed.emit(); }
  protected onBackdrop(e: MouseEvent): void { if (e.target === this.dlg().nativeElement) this.close(); }
  protected submit(e: Event): void {
    e.preventDefault();
    if (this.valid() && !this.busy()) this.confirmed.emit(this.reason().trim());
  }
}
