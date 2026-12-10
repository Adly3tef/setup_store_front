import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { Observable, catchError, finalize, of } from 'rxjs';
import { STORE_NAME } from '../../../core/config/store';
import { CartView } from '../../../core/cart/cart.models';
import { CartService } from '../../../core/cart/cart.service';
import { CatalogService } from '../catalog.service';
import { STORE_PATHS } from '../store-paths';
import { CartItemRow } from './cart-item/cart-item';
import { CART_TEXT } from './cart.config';
import { ComebackBanner } from '../comeback/comeback-banner';
import { OrderSummary } from './order-summary/order-summary';

/**
 * صفحة السلة /cart. الأسعار والمخزون والكوبون كلها من الباك (CartService)، والصفحة بتعرض وبتنفّذ التعديلات.
 * أي طلب شغّال على سطر بيعطّل أزراره، وأي رفض من الباك بيظهر برسالة عربي والسلة بترجع لآخر حالة صحيحة.
 */
@Component({
  selector: 'app-cart',
  imports: [RouterLink, CartItemRow, OrderSummary, ComebackBanner],
  templateUrl: './cart.html',
  styleUrl: './cart.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Cart implements OnInit {
  private readonly cart = inject(CartService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly text = CART_TEXT;
  protected readonly storePath = STORE_PATHS.store;

  protected readonly status = this.cart.status;
  /** السلة الحالية. null = فاضية (زائر جديد) أو لسه بتتحمّل */
  protected readonly view = this.cart.view;
  protected readonly items = computed(() => this.view()?.items ?? []);
  protected readonly isEmpty = computed(() => this.items().length === 0);
  protected readonly ready = computed(() => this.status() === 'ready' || this.view() !== null);

  /** رسوم الشحن من إعدادات الموقع (بالقرش). null لو لسه مجتش أو فشلت */
  protected readonly shippingFee = toSignal(
    inject(CatalogService).settings().pipe(catchError(() => of(null))),
    { initialValue: null },
  );
  protected readonly fee = computed(() => this.shippingFee()?.shippingFee ?? null);

  // ===== حالة التعديلات =====
  /** المنتجات اللي عليها طلب شغّال */
  protected readonly busy = signal<ReadonlySet<string>>(new Set());
  protected readonly clearing = signal(false);
  protected readonly confirmClear = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly anyBusy = computed(() => this.busy().size > 0 || this.clearing());

  constructor() {
    inject(Title).setTitle(`${CART_TEXT.title} | ${STORE_NAME}`);
  }

  /** كل مرة تفتح الصفحة بنجيب السلة من جديد عشان الأسعار والمخزون تبقى حديثة */
  ngOnInit(): void { this.cart.refresh(); }

  protected retry(): void { this.cart.refresh(); }

  protected setQuantity(productId: string, quantity: number): void {
    this.run(productId, this.cart.setQuantity(productId, quantity));
  }

  protected remove(productId: string): void {
    this.run(productId, this.cart.remove(productId));
  }

  protected askClear(): void { this.confirmClear.set(true); }
  protected cancelClear(): void { this.confirmClear.set(false); }

  protected clear(): void {
    if (this.clearing()) return;
    this.clearing.set(true);
    this.error.set(null);
    this.cart.clear().pipe(
      finalize(() => { this.clearing.set(false); this.confirmClear.set(false); }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({ error: (err: Error) => this.error.set(err.message) });
  }

  protected isBusy(productId: string): boolean { return this.busy().has(productId) || this.clearing(); }

  /** بينفّذ تعديل على منتج واحد: بيعطّل سطره لحد ما الرد يوصل، ولو فشل بيعرض الرسالة */
  private run(productId: string, request$: Observable<CartView>): void {
    if (this.busy().has(productId)) return;
    this.setBusy(productId, true);
    this.error.set(null);
    request$.pipe(finalize(() => this.setBusy(productId, false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      error: (err: Error) => this.error.set(err.message),
    });
  }

  private setBusy(productId: string, on: boolean): void {
    this.busy.update((set) => {
      const next = new Set(set);
      if (on) next.add(productId); else next.delete(productId);
      return next;
    });
  }
}
