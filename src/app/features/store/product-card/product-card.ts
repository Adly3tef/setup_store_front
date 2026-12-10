import { ImgPipe } from '../../../shared/pipes/img.pipe';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product } from '../../../shared/models/product';
import { discountPercent, formatEgp } from '../../../shared/utils/money';
import { localized } from '../../../shared/utils/localized';
import { AddToCart } from '../add-to-cart/add-to-cart';
import { STORE_PATHS } from '../store-paths';

/**
 * كارت منتج: صورة، شارة خصم، اسم، سعر (والسعر قبل الخصم)، وزرار "أضف للسلة".
 * بيتستخدم في الرئيسية وقوايم المنتجات وصفحة المنتج (المنتجات المشابهة).
 */
const MAX_SLIDES = 5;
const SLIDE_MS = 1400;

@Component({
  selector: 'app-product-card',
  imports: [ImgPipe, RouterLink, AddToCart],
  templateUrl: './product-card.html',
  styleUrl: './product-card.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCard {
  readonly product = input.required<Product>();
  /** يعرض اسم القسم كرابط فوق الاسم (للعروض المتنوعة في الرئيسية) */
  readonly showCategory = input(false);

  protected readonly link = computed(() => [STORE_PATHS.product, this.product().slug]);
  protected readonly name = computed(() => localized(this.product().name));
  protected readonly categoryPath = STORE_PATHS.category;
  protected readonly categoryName = computed(() => (this.product().category ? localized(this.product().category!.name) : ''));
  /** لحد 5 صور بتتقلّب في الكارت (سحب على الموبايل، وتقليب تلقائي مع الماوس) */
  protected readonly images = computed(() => (this.product().images ?? []).map((i) => i.url).filter(Boolean).slice(0, MAX_SLIDES));
  protected readonly index = signal(0);

  private readonly track = viewChild<ElementRef<HTMLElement>>('track');
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  /** تقليب تلقائي مع الماوس بس (من غير ما نزعج مستخدمي تقليل الحركة أو اللمس) */
  protected start(): void {
    if (this.timer || this.images().length < 2) return;
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.timer = setInterval(() => this.go((this.index() + 1) % this.images().length), SLIDE_MS);
    this.go(1);
  }

  protected stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  protected leave(): void {
    this.stop();
    if (this.index() !== 0) this.go(0);
  }

  protected step(dir: 1 | -1, e: Event): void {
    e.preventDefault();
    e.stopPropagation();
    const n = this.images().length;
    this.go((this.index() + dir + n) % n);
  }

  /** بنحدّث النقطة النشطة من مكان التمرير الفعلي (شغّال في RTL لأننا بنستخدم القيمة المطلقة) */
  protected onScroll(): void {
    const el = this.track()?.nativeElement;
    if (!el || !el.clientWidth) return;
    const i = Math.round(Math.abs(el.scrollLeft) / el.clientWidth);
    if (i !== this.index()) this.index.set(i);
  }

  private go(i: number): void {
    const slide = this.track()?.nativeElement.children[i] as HTMLElement | undefined;
    slide?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
  }

  /** السعر اللي العميل بيدفعه (بعد الخصم لو ساري) */
  private readonly current = computed(() => this.product().effectivePrice ?? this.product().price);
  protected readonly price = computed(() => formatEgp(this.current()));
  protected readonly percent = computed(() => discountPercent(this.product().price, this.current()));
  /** السعر قبل الخصم (بيتعرض مشطوب) أو null */
  protected readonly oldPrice = computed(() => (this.percent() > 0 ? formatEgp(this.product().price) : null));

  protected readonly inStock = computed(() => this.product().inStock ?? this.product().stock > 0);
}
