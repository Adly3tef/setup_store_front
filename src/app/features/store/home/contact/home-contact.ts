import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { StoreSettings } from '../../../../shared/models/store-settings';
import { whatsappUrl } from '../../../../shared/utils/contact-links';
import { STORE_PATHS } from '../../store-paths';
import { HomeService } from '../home.service';

/** شريط تواصل في آخر الرئيسية: واتساب/موبايل من إعدادات الموقع (بيتخفى لو مفيش أي وسيلة تواصل). */
@Component({
  selector: 'app-home-contact',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (wa() || phone()) {
      <section class="container" aria-label="تواصل معنا">
        <div class="band">
          <div class="txt">
            <h2>محتاج مساعدة في الاختيار؟</h2>
            <p>فريقنا جاهز يساعدك تختار المناسب لمكانك ويرد على أي استفسار.</p>
          </div>
          <div class="acts">
            @if (wa(); as w) { <a class="btn wa" [href]="w" target="_blank" rel="noopener noreferrer">كلمنا على واتساب</a> }
            @if (phone(); as p) { <a class="btn call" [href]="'tel:' + p"><span dir="ltr">{{ p }}</span></a> }
            <a class="btn ghost" [routerLink]="contact">صفحة التواصل</a>
          </div>
        </div>
      </section>
    }
  `,
  styles: `
    :host { display: block; }
    .band { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 20px; padding: 28px 32px; background: var(--white); border-radius: 12px; border: 1px solid #e3e6e6; }
    h2 { margin: 0 0 4px; font-family: var(--font-display); font-size: 1.4rem; color: var(--ink); }
    p { margin: 0; color: var(--muted); }
    .acts { display: flex; flex-wrap: wrap; gap: 10px; }
    .btn { display: inline-flex; align-items: center; min-height: 46px; padding-inline: 22px; border-radius: 10px; font-weight: 700; border: 1px solid transparent; transition: filter 0.2s, background 0.2s; }
    .wa { background: #1f9d55; color: #fff; }
    .wa:hover { filter: brightness(1.08); }
    .call { background: var(--green); color: #fff; }
    .call:hover { background: var(--green-dark); }
    .ghost { border-color: var(--line); color: var(--ink); }
    .ghost:hover { background: var(--paper); }
    .btn:focus-visible { outline: 3px solid var(--green); outline-offset: 2px; }
    @media (max-width: 560px) { .band { padding: 20px 16px; } .acts, .btn { width: 100%; justify-content: center; } }
  `,
})
export class HomeContact {
  protected readonly contact = STORE_PATHS.contact;
  private readonly settings = toSignal(inject(HomeService).settings().pipe(catchError(() => of<StoreSettings | null>(null))), { initialValue: null });
  protected readonly wa = computed(() => whatsappUrl(this.settings()?.whatsapp));
  protected readonly phone = computed(() => this.settings()?.phone?.trim() || null);
}
