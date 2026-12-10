import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** أرقام الصفحات اللي بتتعرض: الأولى والأخيرة وحوالين الحالية، وnull = "..." */
export function pageWindow(page: number, pages: number, around = 1): (number | null)[] {
  const keep = new Set([1, pages]);
  for (let i = page - around; i <= page + around; i++) if (i >= 1 && i <= pages) keep.add(i);

  const sorted = [...keep].sort((a, b) => a - b);
  const out: (number | null)[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push(null);
    out.push(n);
  });
  return out;
}

/** ترقيم الصفحات بروابط عادية (?page=N) بتحافظ على باقي الفلاتر في الرابط. مبيظهرش لو في صفحة واحدة. */
@Component({
  selector: 'app-pagination',
  imports: [RouterLink],
  templateUrl: './pagination.html',
  styleUrl: './pagination.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Pagination {
  readonly page = input.required<number>();
  readonly pages = input.required<number>();

  protected readonly items = computed(() => pageWindow(this.page(), this.pages()));

  /** الصفحة الأولى بتشيل الباراميتر من الرابط */
  protected params(n: number): { page: number | null } {
    return { page: n <= 1 ? null : n };
  }
}
