import { inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { parseApiError } from '../../../core/api/api-error';
import { ToastService } from './toast.service';

/** رسالة خطأ مفهومة لأي فشل (الباك بيبعت message بالإنجليزي، ونضيف الحقول لو موجودة). */
export function apiMessage(err: unknown, fallback = 'حصلت مشكلة، حاول تاني'): string {
  const e = parseApiError(err);
  if (!e) return fallback;
  if (e.status === 0) return 'مفيش اتصال بالسيرفر';
  if (e.status === 403) return 'مش مسموحلك بالعملية دي';
  const fields = e.fieldErrors.map((f) => f.message).join('، ');
  return fields || e.message || fallback;
}

/**
 * بينفّذ أي عملية (زرار) بنفس الطريقة: busy أثناء التنفيذ، إشعار نجاح، ورسالة خطأ لو فشلت.
 * بيتعمل جوّا كمبوننت: `private readonly act = new ActionRunner();`
 */
export class ActionRunner {
  private readonly toast = inject(ToastService);
  /** اسم العملية الجارية (عشان نعطّل الأزرار ونظهر "جاري...") */
  readonly busy = signal<string | null>(null);
  /** آخر خطأ لعملية جوّا Dialog (بيتعرض جوّاه) */
  readonly error = signal<string | null>(null);

  run<T>(key: string, request$: Observable<T>, opts: { ok?: string; done?: (res: T) => void; failed?: () => void; toastError?: boolean } = {}): void {
    if (this.busy()) return;
    this.busy.set(key);
    this.error.set(null);
    request$.subscribe({
      next: (res) => {
        this.busy.set(null);
        if (opts.ok) this.toast.success(opts.ok);
        opts.done?.(res);
      },
      error: (err: unknown) => {
        this.busy.set(null);
        const msg = apiMessage(err);
        this.error.set(msg);
        if (opts.toastError !== false) this.toast.error(msg);
        opts.failed?.();
      },
    });
  }

  clearError(): void { this.error.set(null); }
}
