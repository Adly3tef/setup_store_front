import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { NavigationCancel, NavigationEnd, NavigationError, Router } from '@angular/router';
import { filter, take } from 'rxjs';

/** أقل وقت تفضل فيه الصفحة ظاهرة (عشان متبقاش وميض لو الداتا رجعت بسرعة) */
const MIN_VISIBLE_MS = 700;
/** بعد ما آخر طلب يخلص بننتظر شوية لحد ما الكمبوننتات اللي لسه بتبدأ طلباتها */
const SETTLE_MS = 300;
/** أقصى وقت: لو السيرفر مردش، منسيبش المستخدم عالق للأبد */
const MAX_WAIT_MS = 20000;

/**
 * بيتحكم في صفحة اللوود (#app-splash اللي في index.html).
 * بتختفي لما: أول تنقّل يخلص + مفيش أي طلب للباك شغال.
 * الـ splash.interceptor بيبلّغنا بكل طلب بيبدأ وبيخلص.
 */
@Injectable({ providedIn: 'root' })
export class SplashService {
  private readonly doc = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly shownAt = Date.now();
  private pending = 0;
  private navDone = false;
  private hidden = false;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd || e instanceof NavigationCancel || e instanceof NavigationError),
        take(1),
      )
      .subscribe(() => { this.navDone = true; this.schedule(); });
    setTimeout(() => this.hide(), MAX_WAIT_MS);
  }

  requestStarted(): void {
    this.pending++;
    clearTimeout(this.timer);
  }

  requestEnded(): void {
    this.pending = Math.max(0, this.pending - 1);
    this.schedule();
  }

  private schedule(): void {
    if (this.hidden || !this.navDone || this.pending > 0) return;
    clearTimeout(this.timer);
    const wait = Math.max(SETTLE_MS, MIN_VISIBLE_MS - (Date.now() - this.shownAt));
    this.timer = setTimeout(() => { if (this.pending === 0) this.hide(); }, wait);
  }

  private hide(): void {
    if (this.hidden) return;
    this.hidden = true;
    const el = this.doc.getElementById('app-splash');
    if (!el) return;
    el.classList.add('splash-hide');
    setTimeout(() => el.remove(), 600);
  }
}
