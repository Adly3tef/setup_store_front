import {
  AfterViewInit, Component, ElementRef, NgZone, OnDestroy, effect, inject, signal, viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Data, NavigationEnd, Router } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { filter, map, of, startWith, switchMap } from 'rxjs';
import { STORE_NAME } from '../../../core/config/store';
import { AuthMode } from '../auth-mode';
import { Login } from '../login/login';
import { Register } from '../register/register';
import type { SeatScene } from '../scene/seat-scene';

/**
 * الإطار المشترك لصفحتي /login و /register: الكارت + الكرسي/الكنبة 3D + حركة التبديل.
 * بيفضل شغال لما المستخدم ينتقل بين الصفحتين (عشان الانتقال يبقى ناعم)،
 * والفورمات نفسها في login/ و register/.
 */
@Component({
  selector: 'app-auth-layout',
  imports: [Login, Register],
  templateUrl: './auth-layout.html',
  styleUrl: './auth-layout.css',
})
export class AuthLayout implements AfterViewInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);
  private readonly title = inject(Title);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('stage');

  private scene: SeatScene | null = null;
  private destroyed = false;

  protected readonly storeName = STORE_NAME;
  protected readonly sceneReady = signal(false);

  /** الصفحة الحالية: بتتقرا من data بتاعة الراوت (auth.routes.ts) */
  protected readonly mode = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      startWith(null),
      switchMap(() => this.route.firstChild?.data ?? of<Data>({})),
      map((data): AuthMode => (data['mode'] === 'login' ? 'login' : 'register')),
    ),
    { initialValue: 'register' as AuthMode },
  );

  constructor() {
    effect(() => {
      const m = this.mode();
      this.scene?.setVariant(m === 'login' ? 'sofa' : 'chair');
      this.title.setTitle(m === 'login' ? `تسجيل الدخول | ${STORE_NAME}` : `إنشاء حساب | ${STORE_NAME}`);
    });
  }

  async ngAfterViewInit(): Promise<void> {
    try {
      // three.js بيتحمّل في chunk منفصل عشان الصفحة تفتح بسرعة
      const { SeatScene } = await import('../scene/seat-scene');
      if (this.destroyed) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.zone.runOutsideAngular(() => {
        this.scene = new SeatScene(this.canvas().nativeElement, this.mode() === 'login' ? 'sofa' : 'chair', reduced);
      });
      this.sceneReady.set(true);
    } catch {
      /* مفيش WebGL: هنفضل على الخلفية الملونة */
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.scene?.dispose();
  }
}
