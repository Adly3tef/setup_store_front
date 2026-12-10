import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from './toast.service';

@Component({
  selector: 'adm-toast-host',
  template: `
    <div class="adm-toasts" aria-live="polite">
      @for (t of toast.items(); track t.id) {
        <div class="adm-toast" [class.err]="t.kind === 'error'" role="status">
          <span>{{ t.text }}</span>
          <button type="button" aria-label="إغلاق" (click)="toast.dismiss(t.id)">×</button>
        </div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastHost {
  protected readonly toast = inject(ToastService);
}
