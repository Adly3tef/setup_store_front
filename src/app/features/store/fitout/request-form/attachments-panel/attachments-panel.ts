import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, linkedSignal, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { parseApiError } from '../../../../../core/api/api-error';
import { AttachmentKind, FitoutAttachment } from '../../../../../shared/models/fitout';
import { ATTACHMENT_KINDS, UPLOAD_ACCEPT, UPLOAD_LIMITS, checkUploadFile } from '../../fitout.config';
import { ATTACHMENT_KIND_LABELS } from '../../../../../shared/constants/fitout-labels';
import { formatBytes } from '../../../../../shared/utils/bytes';
import { FitoutService } from '../../fitout.service';

/**
 * رفع صور ومخططات المشروع (مسودة بس): بيفحص النوع والحجم قبل الرفع، وبيعرض الملفات المرفوعة ويسمح بحذفها.
 * الحدود زي الباك: 5 ملفات في المرة و15 للطلب.
 */
@Component({
  selector: 'app-attachments-panel',
  templateUrl: './attachments-panel.html',
  styleUrl: './attachments-panel.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttachmentsPanel {
  private readonly fitout = inject(FitoutService);
  private readonly destroyRef = inject(DestroyRef);

  readonly requestId = input.required<string>();
  readonly initial = input<FitoutAttachment[]>([]);

  protected readonly items = linkedSignal(() => this.initial());
  protected readonly kind = signal<AttachmentKind>('space_photo');
  protected readonly busy = signal(false);
  protected readonly errors = signal<string[]>([]);

  protected readonly kinds = ATTACHMENT_KINDS;
  protected readonly kindLabels = ATTACHMENT_KIND_LABELS;
  protected readonly accept = UPLOAD_ACCEPT;
  protected readonly limits = UPLOAD_LIMITS;
  protected readonly size = formatBytes;

  protected pick(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = ''; // عشان نفس الملف يتختار تاني لو فشل
    if (!files.length || this.busy()) return;

    const problems = files.map(checkUploadFile).filter((m): m is string => !!m);
    if (files.length > UPLOAD_LIMITS.perCall) problems.unshift(`ارفع ${UPLOAD_LIMITS.perCall} ملفات على الأكتر في المرة`);
    if (this.items().length + files.length > UPLOAD_LIMITS.perRequest) problems.unshift(`الحد الأقصى ${UPLOAD_LIMITS.perRequest} ملف للطلب`);
    this.errors.set(problems);
    if (problems.length) return;

    this.busy.set(true);
    this.fitout.uploadAttachments(this.requestId(), files, this.kind()).pipe(
      finalize(() => this.busy.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (all) => this.items.set(all),
      error: (err: unknown) => this.errors.set([this.message(err)]),
    });
  }

  protected remove(file: FitoutAttachment): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.errors.set([]);
    this.fitout.removeAttachment(this.requestId(), file._id).pipe(
      finalize(() => this.busy.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: (all) => this.items.set(all),
      error: (err: unknown) => this.errors.set([this.message(err)]),
    });
  }

  protected setKind(event: Event): void { this.kind.set((event.target as HTMLSelectElement).value as AttachmentKind); }

  protected isImage(file: FitoutAttachment): boolean { return file.resourceType === 'image'; }

  private message(err: unknown): string {
    const api = parseApiError(err);
    if (!api || api.status === 0) return 'تعذّر الاتصال بالسيرفر، تأكد من الإنترنت وحاول تاني.';
    if (api.status === 429) return 'رفعت ملفات كتير، جرّب بعد شوية.';
    if (api.status === 409) return 'الطلب اتغيّر أو وصلت للحد الأقصى للملفات.';
    if (/too large/i.test(api.message)) return 'حجم الملف كبير (الصور لحد 5MB، و PDF/DWG/DXF لحد 10MB).';
    if (api.status === 400 || api.status === 415) return 'الملف مش مدعوم أو مش سليم. مسموح: JPG, PNG, WEBP, PDF, DWG, DXF.';
    return 'تعذّر رفع الملف، حاول تاني.';
  }
}
