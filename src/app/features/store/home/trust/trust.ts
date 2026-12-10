import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HOME_TRUST } from '../home.config';

const ICONS: Record<string, string> = {
  truck: 'M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.5 1.5 0 1 0 0-.01M17 19a1.5 1.5 0 1 0 0-.01',
  shield: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4',
  tools: 'M14 6a4 4 0 0 0 5 5l-9 9a2 2 0 0 1-3-3l9-9a4 4 0 0 0-2-2zM5 5l3 3',
  chat: 'M4 5h16v11H9l-5 4z',
};

/** شريط الثقة تحت اللافتة: 4 مميزات بأيقونات. النصوص في home.config.ts. */
@Component({
  selector: 'app-home-trust',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="panel strip" aria-label="مميزاتنا">
      <ul>
        @for (t of items; track t.title) {
          <li>
            <span class="ic" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path [attr.d]="icons[t.icon]" /></svg>
            </span>
            <span><strong>{{ t.title }}</strong><small>{{ t.text }}</small></span>
          </li>
        }
      </ul>
    </section>
  `,
  styles: `
    :host { display: block; } .strip { padding: 22px 12px; border-radius: 18px; }
    ul { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin: 0; padding: 0; list-style: none; }
    li { display: flex; align-items: center; gap: 14px; padding: 6px 16px; } li + li { border-inline-start: 1px solid var(--line); }
    @media (max-width: 960px) { li + li { border-inline-start: 0; } }
    .ic { flex: none; display: grid; place-items: center; width: 52px; height: 52px; border-radius: 50%; background: var(--green-soft); color: var(--green); transition: background .25s, color .25s, transform .25s; } li:hover .ic { background: var(--green); color: var(--white); transform: translateY(-2px); }
    .ic svg { width: 24px; height: 24px; }
    strong { display: block; font-size: 15px; color: var(--ink); }
    small { display: block; font-size: 13px; color: var(--muted); }
    @media (max-width: 960px) { ul { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 560px) { li { padding: 10px; gap: 8px; } .ic { width: 36px; height: 36px; } .ic svg { width: 20px; height: 20px; } strong { font-size: 13.5px; } small { font-size: 12px; } }
  `,
})
export class HomeTrust {
  protected readonly items = HOME_TRUST;
  protected readonly icons = ICONS;
}
