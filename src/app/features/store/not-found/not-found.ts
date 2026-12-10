import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { STORE_NAME } from '../../../core/config/store';
import { STORE_PATHS } from '../store-paths';

/** صفحة 404: أي رابط مش موجود (بتتعرض جوّا إطار المتجر بالناف بار والفوتر). */
@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <section class="container page">
      <p class="code" aria-hidden="true">404</p>
      <h1>الصفحة دي مش موجودة</h1>
      <p class="msg">يمكن الرابط اتغيّر أو اتمسح. تقدر ترجع للرئيسية أو تتصفح المنتجات.</p>
      <div class="actions">
        <a class="btn" [routerLink]="home">الرئيسية</a>
        <a class="btn ghost" [routerLink]="store">تصفح المنتجات</a>
      </div>
    </section>
  `,
  styles: `
    :host { display: block; }
    .page { display: grid; justify-items: center; gap: 12px; padding-block: 72px 96px; text-align: center; }
    .code { margin: 0; font-family: var(--font-display); font-size: clamp(4rem, 12vw, 7rem); font-weight: 700; line-height: 1; color: var(--green); }
    h1 { font-family: var(--font-display); font-size: clamp(1.5rem, 3vw, 2rem); font-weight: 700; }
    .msg { margin: 0; max-width: 28em; color: var(--muted); line-height: 1.8; }
    .actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; margin-top: 12px; }
    .btn { display: inline-flex; align-items: center; min-height: 46px; padding-inline: 26px; font-size: 14px; font-weight: 700; color: var(--white); background: var(--green); border: 1px solid var(--green); border-radius: 10px; transition: background 0.2s; }
    .btn:hover { background: var(--green-dark); }
    .btn.ghost { color: var(--ink); background: var(--white); border-color: var(--line); }
    .btn.ghost:hover { background: var(--green-soft); }
    .btn:focus-visible { outline: 3px solid var(--green); outline-offset: 3px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFound {
  protected readonly home = STORE_PATHS.home;
  protected readonly store = STORE_PATHS.store;
  constructor() { inject(Title).setTitle(`الصفحة غير موجودة | ${STORE_NAME}`); }
}
