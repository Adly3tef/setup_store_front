import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { ApiService } from '../../../core/api/api.service';
import { ActionRunner } from './action-runner';
import { ConfirmDialog } from './confirm-dialog';

/** زرار "ابعت رسالة للعميل": بيوصله إشعار جوه الموقع وعلى موبايله (لو فعّل الإشعارات). */
@Component({
  selector: 'adm-notify',
  imports: [ConfirmDialog],
  template: `
    <button type="button" class="adm-btn" (click)="open.set(true)">ابعت رسالة للعميل</button>
    <adm-confirm [open]="open()" title="رسالة للعميل" [message]="'هتوصل لـ ' + name() + ' كإشعار.'" confirmLabel="ابعت"
      reasonLabel="نص الرسالة" [reasonRequired]="true" [busy]="!!act.busy()" [error]="act.error()" (confirmed)="send($event)" (closed)="close()">
      <label class="adm-field">العنوان
        <input type="text" maxlength="120" [value]="title()" (input)="title.set($any($event.target).value)" placeholder="مثلاً: عرض خاص ليك" />
      </label>
    </adm-confirm>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotifyButton {
  private readonly api = inject(ApiService);
  protected readonly act = new ActionRunner();
  readonly userId = input.required<string>();
  readonly name = input('العميل');
  /** رابط جوه الموقع بيتفتح لما العميل يضغط على الإشعار */
  readonly url = input('/');
  protected readonly open = signal(false);
  protected readonly title = signal('');

  protected close(): void { this.open.set(false); this.act.clearError(); }
  protected send(body: string): void {
    const title = this.title().trim();
    if (title.length < 2) { this.act.error.set('اكتب عنوان للرسالة (حرفين على الأقل).'); return; }
    this.act.run('notify', this.api.post(`/admin/users/${this.userId()}/notify`, { title, body: body.trim(), url: this.url() }), {
      ok: 'الرسالة اتبعتت', toastError: false,
      done: () => { this.title.set(''); this.open.set(false); },
    });
  }
}
