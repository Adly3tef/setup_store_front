import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { AdminProductsService, ProductImage } from '../admin-products.service';
import { ActionRunner } from '../shared/action-runner';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { IMAGE_ACCEPT, checkImage } from '../shared/image-file';

const MAX_IMAGES = 10;

/** صور المنتج: رفع (حتى 10)، تعيين الرئيسية، وحذف. الباك بيرجّع القايمة كلها بعد كل عملية. */
@Component({
  selector: 'adm-product-images',
  imports: [ConfirmDialog],
  template: `
    <section class="adm-card">
      <div class="adm-card-head">
        <h2>الصور ({{ images().length }}/{{ max }})</h2>
        <label class="adm-btn" [class.disabled]="!!act.busy() || images().length >= max">
          {{ act.busy() === 'add' ? 'جاري الرفع...' : '+ رفع صور' }}
          <input type="file" class="adm-file" multiple [accept]="accept" (change)="onPick($event)" [disabled]="!!act.busy() || images().length >= max" />
        </label>
      </div>
      @if (error()) { <p class="adm-error" role="alert">{{ error() }}</p> }
      @if (images().length) {
        <ul class="adm-imgs">
          @for (img of images(); track img._id; let i = $index) {
            <li>
              <img [src]="img.url" alt="" loading="lazy" />
              @if (i === 0) { <span class="adm-chip good main">الرئيسية</span> }
              <span class="adm-imgs-actions">
                @if (i > 0) { <button type="button" class="adm-btn" [disabled]="!!act.busy()" (click)="makeMain(img)">رئيسية</button> }
                <button type="button" class="adm-btn danger" [disabled]="!!act.busy()" (click)="deleting.set(img)">حذف</button>
              </span>
            </li>
          }
        </ul>
      } @else { <p class="adm-muted">مفيش صور لسه. أول صورة بترفعها هي الرئيسية.</p> }
      <p class="adm-hint">JPG / PNG / WEBP، حتى 5 ميجا للصورة.</p>
    </section>

    <adm-confirm [open]="!!deleting()" title="حذف الصورة" message="الصورة هتتحذف نهائياً." tone="danger" confirmLabel="حذف"
      [busy]="act.busy() === 'remove'" [error]="act.error()" (confirmed)="confirmRemove()" (closed)="deleting.set(null)" />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductImages {
  readonly productId = input.required<string>();
  readonly images = input.required<ProductImage[]>();
  readonly changed = output<ProductImage[]>();

  private readonly service = inject(AdminProductsService);
  protected readonly act = new ActionRunner();
  protected readonly accept = IMAGE_ACCEPT;
  protected readonly max = MAX_IMAGES;
  protected readonly error = signal<string | null>(null);
  protected readonly deleting = signal<ProductImage | null>(null);

  protected onPick(e: Event): void {
    const input = e.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length) return;
    const room = this.max - this.images().length;
    const problem = files.map(checkImage).find((p) => p) ?? (files.length > room ? `تقدر ترفع ${room} صورة كمان بس.` : null);
    this.error.set(problem);
    if (problem) return;
    this.act.run('add', this.service.addImages(this.productId(), files), { ok: 'تم رفع الصور', done: (list) => this.changed.emit(list) });
  }

  protected makeMain(img: ProductImage): void {
    this.act.run('main', this.service.setMainImage(this.productId(), img._id), { ok: 'تم تعيين الصورة الرئيسية', done: (list) => this.changed.emit(list) });
  }

  protected confirmRemove(): void {
    const img = this.deleting();
    if (!img) return;
    this.act.run('remove', this.service.removeImage(this.productId(), img._id), {
      ok: 'تم حذف الصورة', toastError: false,
      done: (list) => { this.deleting.set(null); this.changed.emit(list); },
    });
  }
}
