import { ImgPipe } from '../../../../shared/pipes/img.pipe';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DOCUMENT } from '@angular/common';
import { RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { HomeService } from '../home.service';
import { HeroSlide, toHeroSlides } from './hero-slide';
import { HERO_BADGE, HERO_DEFAULT_AUTOPLAY_MS, HERO_SECONDARY_CTA, HERO_SWIPE_MIN_PX, heroInterval } from './hero.config';

/**
 * اللافتة الرئيسية: صورة على الشمال (الأدمن بيتحكم فيها) ونص وزراير على اليمين.
 * - بتتبدّل تلقائي (المدة من HomeService.heroAutoplayMs)، وبتقف لما تقف عليها بالماوس أو بالكيبورد أو لما التبويب يتخفى.
 * - لو المستخدم مفعّل "تقليل الحركة" في جهازه مفيش تبديل تلقائي ولا حركات.
 * - على الموبايل بتتبدّل بالسحب.
 * الداتا من HomeService، ونصوصها الثابتة في hero.config.ts، وألوانها في tokens.css (--hero-*).
 */
@Component({
  selector: 'app-hero',
  imports: [ImgPipe, RouterLink],
  templateUrl: './hero.html',
  styleUrl: './hero.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:visibilitychange)': 'onVisibilityChange()' },
})
export class Hero {
  private readonly doc = inject(DOCUMENT);

  protected readonly badge = HERO_BADGE;
  protected readonly secondary = HERO_SECONDARY_CTA;

  private readonly home = inject(HomeService);

  /** null = لسه بيتحمّل. فاضي = مفيش بانرات (أو حصل خطأ) فاللافتة بتتخفى */
  private readonly loaded = toSignal<HeroSlide[] | null>(
    this.home.banners().pipe(map(toHeroSlides), catchError(() => of<HeroSlide[]>([]))),
    { initialValue: null },
  );
  protected readonly loading = computed(() => this.loaded() === null);
  protected readonly slides = computed(() => this.loaded() ?? []);

  /** مدة ظهور كل صورة (ملي ثانية) */
  protected readonly autoplayMs = toSignal(
    this.home.heroAutoplayMs().pipe(map(heroInterval), catchError(() => of(HERO_DEFAULT_AUTOPLAY_MS))),
    { initialValue: HERO_DEFAULT_AUTOPLAY_MS },
  );

  private readonly index = signal(0);
  /** ترتيب الصورة الظاهرة (بيفضل صح حتى لو عدد الصور اتغيّر) */
  protected readonly active = computed(() => (this.slides().length ? this.index() % this.slides().length : 0));

  // ===== التبديل التلقائي =====
  private readonly hovered = signal(false);
  private readonly focused = signal(false);
  private readonly tabHidden = signal(false);
  private readonly reducedMotion = this.doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  private readonly paused = computed(() => this.hovered() || this.focused() || this.tabHidden());

  constructor() {
    effect((onCleanup) => {
      this.index(); // أي تبديل (يدوي أو تلقائي) بيعيد العدّاد من الأول
      if (this.slides().length < 2 || this.paused() || this.stopped() || this.reducedMotion) return;
      const id = setInterval(() => this.go(this.active() + 1, false), this.autoplayMs());
      onCleanup(() => clearInterval(id));
    });
  }

  /** بعد أول تحكّم يدوي (نقطة/سحب) التبديل التلقائي بيقف نهائياً (توصية Baymard) */
  private readonly stopped = signal(false);

  protected go(i: number, byUser = true): void {
    const n = this.slides().length;
    if (byUser) this.stopped.set(true);
    if (n) this.index.set(((i % n) + n) % n);
  }
  protected next(): void { this.go(this.active() + 1); }
  protected prev(): void { this.go(this.active() - 1); }

  // ===== الإيقاف المؤقت =====
  protected onPointerEnter(e: PointerEvent): void { if (e.pointerType === 'mouse') this.hovered.set(true); }
  protected onPointerLeave(e: PointerEvent): void { if (e.pointerType === 'mouse') this.hovered.set(false); }
  /** بنوقف بس لو الفوكس جاي من الكيبورد (مش بعد ضغطة ماوس على نقطة) */
  protected onFocusIn(e: FocusEvent): void { this.focused.set((e.target as Element).matches(':focus-visible')); }
  protected onFocusOut(): void { this.focused.set(false); }
  protected onVisibilityChange(): void { this.tabHidden.set(this.doc.hidden); }

  // ===== السحب على الموبايل =====
  private swipeStart: { x: number; y: number } | null = null;

  protected onPointerDown(e: PointerEvent): void {
    this.swipeStart = e.pointerType === 'touch' ? { x: e.clientX, y: e.clientY } : null;
  }
  protected onPointerUp(e: PointerEvent): void {
    const start = this.swipeStart;
    this.swipeStart = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) < HERO_SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy)) return;
    // الموقع RTL: السحب لليمين = الصورة اللي بعدها
    if (dx > 0) this.next(); else this.prev();
  }
  protected onPointerCancel(): void { this.swipeStart = null; }
}
