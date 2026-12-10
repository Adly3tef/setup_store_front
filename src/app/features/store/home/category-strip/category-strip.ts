import { ChangeDetectionStrategy, Component, DestroyRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { Category } from '../../../../shared/models/category';
import { Product } from '../../../../shared/models/product';
import { ImgPipe } from '../../../../shared/pipes/img.pipe';
import { localized } from '../../../../shared/utils/localized';
import { STORE_PATHS } from '../../store-paths';
import { HomeService } from '../home.service';

interface Tile { key: string; slug: string; name: string; imgs: string[]; coverFirst: boolean }

const MAX_IMAGES = 4;
const TICK_MS = 1500;
/** كل تايل بيبدّل صورته كل 3 نبضات (≈4.5 ثانية)، وبفارق نبضة عن اللي جنبه عشان مايتقلبوش كلهم مع بعض */
const EVERY = 3;

/**
 * "تسوّق حسب القسم": كل الأقسام كتايلات (صورة فوق واسم تحت). صورة كل قسم بتتقلب لوحدها بين صورة القسم وصور منتجاته (crossfade)، وبتملا التايل كله.
 * بيقف مع الماوس/الفوكس وفي التبويب المخفي ولمستخدمي "تقليل الحركة".
 * (Baymard: الرئيسية لازم تعرض نسبة كبيرة من أقسام المتجر.)
 */
@Component({
  selector: 'app-home-category-strip',
  imports: [RouterLink, ImgPipe],
  templateUrl: './category-strip.html',
  styleUrl: './category-strip.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeCategoryStrip {
  protected readonly categoryPath = STORE_PATHS.category;
  protected readonly storePath = STORE_PATHS.store;
  private readonly home = inject(HomeService);
  private readonly cats = toSignal(this.home.categories().pipe(catchError(() => of<Category[]>([]))), { initialValue: [] as Category[] });
  private readonly pool = toSignal(this.home.pool().pipe(catchError(() => of<Product[]>([]))), { initialValue: [] as Product[] });

  protected readonly tiles = computed<Tile[]>(() => {
    const pool = this.pool();
    return this.cats().map((c) => {
      const imgs: string[] = [];
      if (c.image?.url) imgs.push(c.image.url);
      for (const p of pool) {
        if (imgs.length >= MAX_IMAGES) break;
        const url = p.images?.[0]?.url;
        if (p.category?._id === c._id && url && !imgs.includes(url)) imgs.push(url);
      }
      return { key: c._id, slug: c.slug, name: localized(c.name), imgs, coverFirst: !!c.image?.url };
    });
  });

  private readonly index = signal<Record<string, number>>({});
  private paused = false;
  private tick = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const timer = setInterval(() => this.step(), TICK_MS);
      destroyRef.onDestroy(() => clearInterval(timer));
    });
  }

  protected at(key: string): number { return this.index()[key] ?? 0; }
  protected pause(on: boolean): void { this.paused = on; }
  protected initial(t: Tile): string { return t.name.trim().charAt(0); }

  private step(): void {
    if (this.paused || document.hidden) return;
    this.tick++;
    const next = { ...this.index() };
    this.tiles().forEach((t, k) => {
      if (t.imgs.length > 1 && (this.tick + k) % EVERY === 0) next[t.key] = ((next[t.key] ?? 0) + 1) % t.imgs.length;
    });
    this.index.set(next);
  }
}
