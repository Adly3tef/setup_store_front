import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CartService } from '../../../core/cart/cart.service';
import { AuthService } from '../../../core/auth/auth.service';

type AddState = 'idle' | 'adding' | 'added';

/** مدة ما رسالة "تمت الإضافة" تفضل ظاهرة (ملي ثانية) */
const ADDED_FLASH_MS = 1800;

/**
 * زرار "أضف للسلة" + حالته (جاري الإضافة / تمت / خطأ بالعربي). بيتستخدم في كارت المنتج وصفحة المنتج.
 * الإضافة فعلاً عن طريق CartService.
 */
@Component({
  selector: 'app-add-to-cart',
  templateUrl: './add-to-cart.html',
  styleUrl: './add-to-cart.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddToCart {
  private readonly cart = inject(CartService);
  /** الأدمن والموظف مبيشتروش من المتجر (الباك بيرفض) فمفيش زرار */
  protected readonly staff = inject(AuthService).isStaff;
  private readonly destroyRef = inject(DestroyRef);

  readonly productId = input.required<string>();
  /** اسم المنتج (للقارئ الصوتي) */
  readonly name = input('');
  readonly inStock = input(true);
  readonly quantity = input(1);

  protected readonly state = signal<AddState>('idle');
  protected readonly error = signal<string | null>(null);
  private flashTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.flashTimer));
  }

  protected add(): void {
    if (this.state() === 'adding' || !this.inStock()) return;
    this.state.set('adding');
    this.error.set(null);

    this.cart.add(this.productId(), this.quantity()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.state.set('added');
        clearTimeout(this.flashTimer);
        this.flashTimer = setTimeout(() => this.state.set('idle'), ADDED_FLASH_MS);
      },
      error: (err: Error) => {
        this.state.set('idle');
        this.error.set(err.message);
      },
    });
  }
}
