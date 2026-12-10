import { ImgPipe } from '../../../../shared/pipes/img.pipe';
import { ChangeDetectionStrategy, Component, ElementRef, computed, input, linkedSignal, viewChild } from '@angular/core';
import { UploadedFile } from '../../../../shared/models/uploaded-file';

/** معرض صور المنتج: صورة كبيرة وتحتها صور مصغّرة. الصورة الأولى هي الرئيسية. لو مفيش صور بيظهر مكانها. */
@Component({
  selector: 'app-product-gallery',
  imports: [ImgPipe],
  templateUrl: './gallery.html',
  styleUrl: './gallery.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductGallery {
  readonly images = input.required<readonly UploadedFile[]>();
  /** وصف الصورة (اسم المنتج) */
  readonly alt = input('');

  /** بيرجع لأول صورة لما المنتج يتغيّر */
  protected readonly selected = linkedSignal<readonly UploadedFile[], number>({ source: this.images, computation: () => 0 });
  protected readonly current = computed(() => this.images()[this.selected()] ?? null);

  protected select(i: number): void { this.selected.set(i); }

  // ===== معاينة كبيرة (الضغط على الصورة) =====
  private readonly zoom = viewChild<ElementRef<HTMLDialogElement>>('zoom');
  protected openZoom(): void { this.zoom()?.nativeElement.showModal(); }
  protected closeZoom(): void { this.zoom()?.nativeElement.close(); }
  protected step(dir: 1 | -1): void {
    const n = this.images().length;
    this.selected.set((this.selected() + dir + n) % n);
  }
}
