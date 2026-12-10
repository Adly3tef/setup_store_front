import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { StarRating } from '../../../../shared/ui/star-rating/star-rating';
import { REVIEWS_TEXT } from '../../reviews/reviews.config';
import { STORE_PATHS } from '../../store-paths';
import { HomeService } from '../home.service';

/** آراء العملاء في الرئيسية: المتوسط والعدد وأحدث التقييمات. بيختفي لو مفيش تقييمات. */
@Component({
  selector: 'app-home-reviews',
  imports: [RouterLink, StarRating],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (data(); as d) {
      <section class="container" aria-labelledby="hr-title">
        <header>
          <div>
            <h2 id="hr-title">{{ text.title }}</h2>
            @if (d.count > 0) { <p class="sum"><strong>{{ d.average }}</strong> <app-star-rating [value]="d.average" /> <span>{{ text.basedOn(d.count) }}</span></p> }
          </div>
          <div class="acts">
            <a class="write" [routerLink]="paths.reviews">✎ اكتب تقييمك</a>
            @if (d.count > 0) { <a [routerLink]="paths.reviews">{{ text.allReviews }}</a> }
          </div>
        </header>
        @if (d.count === 0) {
          <div class="panel empty"><p>لسه مفيش تقييمات. كن أول واحد يشاركنا رأيه!</p><a class="write" [routerLink]="paths.reviews">اكتب أول تقييم</a></div>
        } @else {
          <ul>
            @for (r of d.latest; track r._id) {
              <li class="panel">
                <div class="top"><strong>{{ r.displayName }}</strong><app-star-rating [value]="r.rating" /></div>
                <p>{{ r.comment }}</p>
              </li>
            }
          </ul>
        }
      </section>
    }
  `,
  styles: `
    :host { display: block; }
    header { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 16px; }
    h2 { font-family: var(--font-display); font-size: clamp(1.35rem, 2.2vw, 1.85rem); font-weight: 700; }
    .sum { display: flex; align-items: center; gap: 8px; margin: 4px 0 0; color: var(--muted); font-size: 14px; } .sum strong { color: var(--ink); font-size: 1.2rem; }
    .acts { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
    .write { display: inline-flex; align-items: center; padding: 8px 16px; border-radius: 999px; background: var(--green); color: var(--white) !important; font-weight: 700; transition: background .2s, transform .15s; } .write:hover { background: var(--green-dark); } .write:active { transform: scale(.97); }
    .empty { display: grid; justify-items: center; gap: 12px; padding: 28px 16px; text-align: center; } .empty p { display: block; color: var(--muted); }
    header a { flex: none; font-size: 14px; font-weight: 600; color: var(--green); }
    ul { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr)); gap: 12px; }
    li { display: grid; gap: 8px; align-content: start; min-width: 0; }
    .top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    p { margin: 0; line-height: 1.8; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
    @media (max-width: 560px) { ul li:nth-child(n + 4) { display: none; } }
  `,
})
export class HomeReviews {
  protected readonly text = REVIEWS_TEXT;
  protected readonly paths = STORE_PATHS;
  protected readonly data = toSignal(inject(HomeService).reviews().pipe(catchError(() => of(null))), { initialValue: null });
}
