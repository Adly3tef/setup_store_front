import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { STORE_PATHS } from '../../store-paths';
import { HOME_STEPS } from '../home.config';

/** "ازاي بنجهّز منشأتك؟": 4 خطوات + زرار يفتح صفحة التجهيز. النصوص في home.config.ts. */
@Component({
  selector: 'app-home-steps',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="container" [attr.aria-label]="cfg.title">
     <div class="band">
      <div>
        <header>
          <h2>{{ cfg.title }}</h2>
          <p>{{ cfg.subtitle }}</p>
        </header>
        <ol>
          @for (s of cfg.items; track s.title; let i = $index) {
            <li>
              <span class="n" aria-hidden="true">{{ i + 1 }}</span>
              <h3>{{ s.title }}</h3>
              <p>{{ s.text }}</p>
            </li>
          }
        </ol>
        <div class="cta"><a class="btn" [routerLink]="fitout">{{ cfg.cta }}</a></div>
      </div>
     </div>
    </section>
  `,
  styles: `
    :host { display: block; }
    /* لوحة فاتحة ودافية بدل البني الغامق: مريحة للعين وبتفصل القسم من غير ما تتقّل الصفحة */
    .band { padding: 44px 28px 40px; border-radius: 20px; background: linear-gradient(180deg, #fbf6ec 0%, #f4ecdc 100%); border: 1px solid #eadfca; color: var(--ink); }
    header { text-align: center; margin-bottom: 36px; }
    h2 { margin: 0 0 8px; font-family: var(--font-display); font-size: clamp(1.4rem, 2.4vw, 1.9rem); font-weight: 800; color: var(--ink); }
    header p { margin: 0; color: var(--muted); }
    ol { position: relative; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px; margin: 0; padding: 0; list-style: none; }
    /* خط واصل بين الدواير */
    ol::before { content: ''; position: absolute; inset-inline: 12.5%; top: 24px; border-top: 2px dashed #d9c9a8; }
    li { position: relative; display: grid; justify-items: center; text-align: center; gap: 6px; padding: 0 8px; }
    .n { position: relative; display: grid; place-items: center; width: 48px; height: 48px; margin-bottom: 8px; border-radius: 50%; background: var(--green); color: var(--white); font-weight: 800; font-size: 18px; box-shadow: 0 0 0 6px #f7f0e2; transition: transform .25s; }
    @media (hover: hover) { li:hover .n { transform: scale(1.08); } }
    h3 { margin: 0; font-size: 17px; color: var(--ink); }
    li p { margin: 0; max-width: 240px; font-size: 14px; line-height: 1.8; color: var(--muted); }
    .cta { display: flex; justify-content: center; margin-top: 34px; }
    .btn { display: inline-flex; align-items: center; min-height: 50px; padding-inline: 34px; border-radius: 999px; background: var(--green); color: var(--white); font-weight: 800; box-shadow: 0 6px 16px rgb(31 92 71 / .25); transition: background 0.2s, transform 0.2s, box-shadow 0.2s; }
    .btn:hover { background: var(--green-dark); transform: translateY(-1px); box-shadow: 0 8px 20px rgb(31 92 71 / .3); }
    .btn:focus-visible { outline: 3px solid var(--gold); outline-offset: 3px; }
    @media (max-width: 960px) { ol { grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: 28px; } ol::before { display: none; } }
    @media (max-width: 560px) { .band { padding: 32px 16px; } ol { grid-template-columns: minmax(0, 1fr); } li { grid-template-columns: auto 1fr; justify-items: start; text-align: start; column-gap: 14px; row-gap: 2px; } .n { grid-row: span 2; margin: 0; } li p { max-width: none; } }
  `,
})
export class HomeSteps {
  protected readonly cfg = HOME_STEPS;
  protected readonly fitout = STORE_PATHS.fitout;
}
