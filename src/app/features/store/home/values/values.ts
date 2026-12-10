import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HOME_VALUES } from '../home.config';

const ICONS: Record<string, string> = {
  quality: 'M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.3 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z',
  trust: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4',
  commit: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  care: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
};

/** "قيمنا": 4 قيم ثابتة. النصوص في home.config.ts (HOME_VALUES). */
@Component({
  selector: 'app-home-values',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="container" aria-labelledby="hv-title">
      <header>
        <span class="eyebrow">{{ cfg.eyebrow }}</span>
        <h2 id="hv-title">{{ cfg.title }}</h2>
        <p>{{ cfg.subtitle }}</p>
      </header>
      <ul>
        @for (v of cfg.items; track v.title; let i = $index) {
          <li>
            <span class="ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path [attr.d]="icons[v.icon]" /></svg></span>
            <h3>{{ v.title }}</h3>
            <p>{{ v.text }}</p>
            <span class="no" aria-hidden="true">0{{ i + 1 }}</span>
          </li>
        }
      </ul>
    </section>
  `,
  styles: `
    :host { display: block; }
    header { max-width: 560px; margin: 0 auto 24px; text-align: center; }
    .eyebrow { display: block; font-size: 13px; font-weight: 700; color: var(--gold-dark); margin-bottom: 4px; }
    h2 { margin: 0 0 6px; font-family: var(--font-display); font-size: clamp(1.4rem, 2.4vw, 1.9rem); color: var(--ink); }
    header p { margin: 0; color: var(--muted); line-height: 1.8; }
    ul { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; margin: 0; padding: 0; list-style: none; }
    li { position: relative; overflow: hidden; padding: 24px 20px; background: var(--white); border: 1px solid var(--line); border-radius: 18px; transition: transform .25s, box-shadow .25s, border-color .25s; }
    @media (hover: hover) { li:hover { transform: translateY(-4px); box-shadow: 0 12px 28px rgb(43 29 20 / .1); border-color: var(--sand); } }
    .ic { display: grid; place-items: center; width: 52px; height: 52px; margin-bottom: 14px; border-radius: 50%; color: var(--green); background: var(--green-soft); }
    .ic svg { width: 26px; height: 26px; }
    h3 { margin: 0 0 6px; font-size: 1.1rem; color: var(--ink); }
    li p { margin: 0; font-size: 14px; line-height: 1.9; color: var(--muted); }
    .no { position: absolute; inset-block-start: 10px; inset-inline-end: 16px; font-family: var(--font-display); font-size: 2.2rem; font-weight: 700; color: var(--sand); opacity: .35; }
    @media (max-width: 960px) { ul { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 520px) { ul { gap: 10px; } li { padding: 18px 14px; } h3 { font-size: 1rem; } li p { font-size: 13px; } }
    @media (prefers-reduced-motion: reduce) { li { transition: none; } li:hover { transform: none; } }
  `,
})
export class HomeValues {
  protected readonly cfg = HOME_VALUES;
  protected readonly icons = ICONS;
}
