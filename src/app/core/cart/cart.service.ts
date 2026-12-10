import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { Observable, catchError, finalize, map, tap, throwError } from 'rxjs';
import { ApiService } from '../api/api.service';
import { parseApiError } from '../api/api-error';
import { AuthService } from '../auth/auth.service';
import { CartApiResponse, CartView } from './cart.models';
import { CART_MESSAGES, cartErrorMessage, couponErrorMessage, referralErrorMessage } from './cart.messages';
import { clearCartToken, readCartToken, writeCartToken } from './cart-token';

export type CartStatus = 'idle' | 'loading' | 'ready' | 'error';

/**
 * حالة السلة ونداءات /cart. كل نداء بيرجّع السلة كاملة من الباك فبنحدّث الحالة منها (الباك هو المصدر الوحيد للأسعار والمخزون).
 * - الزائر: الباك بيعمله سلة ويرجّع cartToken نحفظه، والـ cartTokenInterceptor بيبعته مع كل نداء.
 * - المسجّل: السلة مربوطة بحسابه (توكن الدخول بيتبعت عن طريق authInterceptor).
 * - لما الزائر يسجّل دخول: سلته بتتدمج في سلة حسابه (POST /cart/merge) تلقائياً.
 * الدوال اللي بتغيّر السلة بترمي Error رسالته عربي جاهزة للعرض.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  private readonly _view = signal<CartView | null>(null);
  private readonly _status = signal<CartStatus>('idle');
  /** في تحميل شغّال دلوقتي؟ (عشان مانبعتش نفس الطلب مرتين، خصوصاً الدمج) */
  private refreshing = false;

  /** السلة الحالية (null لحد ما تتحمّل أول مرة) */
  readonly view = this._view.asReadonly();
  readonly status = this._status.asReadonly();
  /** عدد القطع في السلة (للأيقونة في الناف بار) */
  readonly count = computed(() => this._view()?.itemsCount ?? 0);

  constructor() {
    // أول ما الموقع يفتح، وكل ما المستخدم يدخل أو يخرج: نحمّل السلة (ولو دخل وعنده سلة زائر ندمجها)
    effect(() => {
      this.auth.isLoggedIn();
      untracked(() => this.refresh());
    });
  }

  /** بيحمّل السلة من الباك. لو مفيش سلة أصلاً (زائر جديد) مبنعملش نداء. */
  refresh(): void {
    if (this.refreshing) return;
    // الموظف والأدمن ممنوعين من /cart في الباك (403) — مفيش سلة ليهم
    if (this.auth.isStaff()) { this._view.set(null); this._status.set('ready'); return; }
    const loggedIn = this.auth.isLoggedIn();
    const guestToken = readCartToken();

    if (!loggedIn && !guestToken) {
      this._view.set(null);
      this._status.set('ready');
      return;
    }

    // لو أول طلب والسلة لسه مفيهاش داتا نظهر "جاري التحميل"، وإلا نكمّل بالموجود لحد ما الرد يوصل
    if (!this._view()) this._status.set('loading');

    // مسجّل دخول وعنده سلة زائر: ندمجها الأول. لو الدمج فشل نكمّل ونحاول تاني في أول تحميل جاي.
    const request$ =
      loggedIn && guestToken
        ? this.api.post<CartApiResponse>('/cart/merge', {}).pipe(
            tap(() => clearCartToken()),
            catchError(() => this.api.get<CartApiResponse>('/cart')),
          )
        : this.api.get<CartApiResponse>('/cart');

    this.refreshing = true;
    request$.pipe(finalize(() => (this.refreshing = false))).subscribe({
      next: (res) => this.apply(res),
      error: () => this._status.set(this._view() ? 'ready' : 'error'),
    });
  }

  /** بيضيف منتج للسلة. بيرجّع العدد الجديد. */
  add(productId: string, quantity = 1): Observable<number> {
    return this.mutate(this.api.post<CartApiResponse>('/cart/items', { productId, quantity }), CART_MESSAGES.addFailed).pipe(
      map((view) => view.itemsCount),
    );
  }

  /** بيحدد كمية منتج في السلة (1 إلى 100، والباك بيرفض أكتر من المتاح) */
  setQuantity(productId: string, quantity: number): Observable<CartView> {
    return this.mutate(this.api.patch<CartApiResponse>(`/cart/items/${productId}`, { quantity }), CART_MESSAGES.updateFailed);
  }

  remove(productId: string): Observable<CartView> {
    return this.mutate(this.api.delete<CartApiResponse>(`/cart/items/${productId}`), CART_MESSAGES.updateFailed);
  }

  clear(): Observable<CartView> {
    return this.mutate(this.api.delete<CartApiResponse>('/cart'), CART_MESSAGES.updateFailed);
  }

  /** كوبون (للمسجّلين بس). بيرمي Error عربي لو الكود مرفوض. */
  applyCoupon(code: string): Observable<CartView> {
    return this.api.post<CartApiResponse>('/cart/coupon', { code }).pipe(
      tap((res) => this.apply(res)),
      map((res) => res.data),
      catchError((err: unknown) => {
        const parsed = parseApiError(err);
        return throwError(() => new Error(couponErrorMessage(parsed?.status ?? 0, parsed?.message ?? '')));
      }),
    );
  }

  removeCoupon(): Observable<CartView> {
    return this.mutate(this.api.delete<CartApiResponse>('/cart/coupon'), CART_MESSAGES.updateFailed);
  }

  /** كود دعوة (للمسجّلين بس، في خانة لوحده). بيرمي Error عربي لو مرفوض. */
  applyReferral(code: string): Observable<CartView> {
    return this.api.post<CartApiResponse>('/cart/referral', { code }).pipe(
      tap((res) => this.apply(res)),
      map((res) => res.data),
      catchError((err: unknown) => {
        const parsed = parseApiError(err);
        return throwError(() => new Error(referralErrorMessage(parsed?.status ?? 0, parsed?.message ?? '')));
      }),
    );
  }

  removeReferral(): Observable<CartView> {
    return this.mutate(this.api.delete<CartApiResponse>('/cart/referral'), CART_MESSAGES.updateFailed);
  }

  // ===== داخلي =====

  private apply(res: CartApiResponse): void {
    if (res.cartToken) writeCartToken(res.cartToken);
    this._view.set(res.data);
    this._status.set('ready');
  }

  /** ينفّذ نداء بيغيّر السلة: بيحدّث الحالة من الرد، ولو فشل بيترجم الخطأ لعربي (وبيرجّع السلة لآخر حالة صحيحة من الباك) */
  private mutate(request$: Observable<CartApiResponse>, fallback: string): Observable<CartView> {
    return request$.pipe(
      tap((res) => this.apply(res)),
      map((res) => res.data),
      catchError((err: unknown) => {
        const parsed = parseApiError(err);
        // 404/400 معناها إن السلة اتغيّرت من ناحية الباك (منتج اتشال، مخزون قل): نعيد التحميل عشان الشاشة تبقى صح
        if (parsed && parsed.status >= 400 && parsed.status < 500) this.refresh();
        return throwError(() => new Error(cartErrorMessage(parsed?.status ?? 0, parsed?.message ?? '', fallback)));
      }),
    );
  }
}
