import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { ImgPipe } from '../../../shared/pipes/img.pipe';
import { whatsappUrlWithText } from '../../../shared/utils/contact-links';
import { localized } from '../../../shared/utils/localized';
import { formatEgp } from '../../../shared/utils/money';
import { CatalogService } from '../catalog.service';
import { STORE_PATHS } from '../store-paths';
import { ChatbotService } from './chatbot.service';

const STOCK = { in_stock: 'متوفر', low_stock: 'كمية قليلة', out_of_stock: 'غير متوفر' } as const;

/**
 * مساعد المتجر: زرار عائم + نافذة محادثة. الباك بيرد بنص + (منتجات | أقسام | تواصل | رابط تجهيز) والأزرار السريعة.
 * بيتحمّل lazy (@defer في StoreShell) فمش بيتقل على أول تحميل.
 */
@Component({
  selector: 'app-chatbot',
  imports: [FormsModule, RouterLink, ImgPipe],
  templateUrl: './chatbot.html',
  styleUrl: './chatbot.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Chatbot {
  protected readonly bot = inject(ChatbotService);
  protected readonly paths = STORE_PATHS;
  protected readonly label = localized;
  protected readonly money = formatEgp;
  protected readonly stock = STOCK;

  protected readonly open = signal(false);

  // زرار "اطلب عرض سعر" جنب زرار الشات: بيفتح واتساب المنصة (الرقم من الإعدادات) برسالة جاهزة، وبيختفي لو الرقم مش متسجّل
  private readonly settings = toSignal(inject(CatalogService).settings().pipe(catchError(() => of(null))), { initialValue: null });
  protected readonly quoteUrl = computed(() => whatsappUrlWithText(this.settings()?.whatsapp, 'السلام عليكم، عايز أطلب عرض سعر'));
  protected text = '';
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  private readonly input = viewChild<ElementRef<HTMLInputElement>>('field');

  constructor() {
    // أي رسالة جديدة (أو "بيكتب...") بتنزّل بالقايمة لآخرها
    effect(() => {
      this.bot.messages(); this.bot.busy();
      queueMicrotask(() => { const el = this.list()?.nativeElement; if (el) el.scrollTop = el.scrollHeight; });
    });
  }

  protected toggle(): void {
    const next = !this.open();
    this.open.set(next);
    if (next) { this.bot.welcome(); queueMicrotask(() => this.input()?.nativeElement.focus()); }
  }

  protected close(): void { this.open.set(false); }

  protected submit(): void { this.bot.send(this.text); this.text = ''; }

  protected quick(q: string): void { this.bot.send(q); }

  /** آخر رسالة بوت بس هي اللي بنعرض أزرارها السريعة */
  protected isLastBot(id: number): boolean {
    const l = this.bot.messages();
    return l.length > 0 && l[l.length - 1].id === id;
  }

  protected fitoutLink(slug?: string): string { return slug ? `${STORE_PATHS.fitout}/${slug}` : STORE_PATHS.fitout; }
}
