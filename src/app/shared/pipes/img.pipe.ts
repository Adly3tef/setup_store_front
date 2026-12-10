import { Pipe, PipeTransform } from '@angular/core';
import { optimizeImage } from '../utils/image-url';

/** `[src]="url | img:480"` → نسخة مصغّرة سريعة من الصورة (للعرض بس). */
@Pipe({ name: 'img' })
export class ImgPipe implements PipeTransform {
  transform(url: string | null | undefined, width = 600): string {
    return optimizeImage(url, width);
  }
}
