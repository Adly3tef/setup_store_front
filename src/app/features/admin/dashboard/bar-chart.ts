import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';

export interface ChartPoint { label: string; value: number }

const W = 640;
const H = 220;
const PAD = { top: 14, right: 8, bottom: 26, left: 8 };

/**
 * رسم أعمدة SVG بسيط من غير مكتبة. الأعمدة أخضر، والتلميح (القيمة واليوم) بيظهر فوق الشارت
 * عند المرور/الضغط/الفوكس بالكيبورد. كل عمود له aria-label عشان قارئ الشاشة.
 */
@Component({
  selector: 'adm-bar-chart',
  template: `
    <figure class="chart">
      <div class="readout" aria-live="polite">
        @if (active(); as p) { <strong>{{ format()(p.value) }}</strong> <span>{{ p.label }}</span> }
        @else { <span>أعلى قيمة: <strong>{{ format()(peak()) }}</strong> · مرّر على عمود لعرض يومه</span> }
      </div>
      <svg [attr.viewBox]="'0 0 ' + w + ' ' + h" preserveAspectRatio="none" role="img" [attr.aria-label]="title()" (mouseleave)="hover.set(null)">
        @for (t of ticks(); track t.y) { <line [attr.x1]="0" [attr.x2]="w" [attr.y1]="t.y" [attr.y2]="t.y" class="grid" /> }
        @for (b of bars(); track b.i) {
          <rect class="bar" [class.on]="hover() === b.i" [attr.x]="b.x" [attr.y]="b.y" [attr.width]="b.w" [attr.height]="b.h" rx="2" />
          <!-- منطقة تفاعل بطول الشارت كله عشان الأيام الصفرية تتحدد برضه -->
          <rect class="hit" [attr.x]="b.slotX" y="0" [attr.width]="b.slotW" [attr.height]="h" tabindex="0" role="img"
            [attr.aria-label]="b.label + ': ' + format()(b.value)"
            (mouseenter)="hover.set(b.i)" (focus)="hover.set(b.i)" (blur)="hover.set(null)" (click)="hover.set(b.i)" />
        }
      </svg>
      <div class="axis"><span>{{ first() }}</span><span>{{ last() }}</span></div>
    </figure>
  `,
  styles: `
    :host { display: block; }
    .chart { margin: 0; display: grid; gap: 6px; }
    .readout { min-height: 26px; display: flex; gap: 8px; align-items: baseline; color: var(--muted); font-size: 14px; }
    .readout strong { color: var(--ink); font-size: 16px; font-variant-numeric: tabular-nums; }
    svg { width: 100%; height: 220px; display: block; }
    .grid { stroke: var(--line); stroke-width: 1; vector-effect: non-scaling-stroke; stroke-dasharray: 3 4; }
    .hit { fill: transparent; outline: none; }
    .hit:focus-visible { fill: color-mix(in srgb, var(--gold) 18%, transparent); }
    .bar { fill: var(--green); opacity: 0.85; outline: none; transition: opacity 0.12s; }
    .bar.on { opacity: 1; fill: var(--green-dark); }
    .axis { display: flex; justify-content: space-between; font-size: 12.5px; color: var(--muted); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarChart {
  readonly points = input.required<ChartPoint[]>();
  readonly title = input('رسم بياني');
  readonly format = input<(n: number) => string>((n) => String(n));

  protected readonly w = W;
  protected readonly h = H;
  protected readonly hover = signal<number | null>(null);

  protected readonly peak = computed(() => Math.max(0, ...this.points().map((p) => p.value)));
  private readonly max = computed(() => Math.max(1, ...this.points().map((p) => p.value)));

  protected readonly bars = computed(() => {
    const pts = this.points();
    const slot = (W - PAD.left - PAD.right) / Math.max(1, pts.length);
    const inner = H - PAD.top - PAD.bottom;
    const max = this.max();
    return pts.map((p, i) => {
      const h = p.value > 0 ? Math.max(2, (p.value / max) * inner) : 0;
      return { i, label: p.label, value: p.value, x: PAD.left + i * slot + slot * 0.12, w: slot * 0.76, h, y: H - PAD.bottom - h, slotX: PAD.left + i * slot, slotW: slot };
    });
  });
  protected readonly ticks = computed(() => [0.25, 0.5, 0.75, 1].map((f) => ({ y: H - PAD.bottom - f * (H - PAD.top - PAD.bottom) })));
  protected readonly active = computed(() => {
    const i = this.hover();
    return i === null ? null : this.points()[i] ?? null;
  });
  protected readonly first = computed(() => this.points()[0]?.label ?? '');
  protected readonly last = computed(() => this.points().at(-1)?.label ?? '');
}
