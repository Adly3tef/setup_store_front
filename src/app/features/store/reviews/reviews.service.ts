import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService, QueryParams } from '../../../core/api/api.service';
import { ApiPagedResponse, ApiResponse, PageMeta } from '../../../core/api/api-response';
import { MyReview, Review, ReviewSummary } from '../../../shared/models/review';

export type ReviewSort = 'newest' | 'highest' | 'lowest';
export interface ReviewsPage { items: Review[]; meta: PageMeta }

/** تقييمات المتجر ككل (مش لكل منتج). القراءة عامة، والكتابة لعميل مسجّل دخول. */
@Injectable({ providedIn: 'root' })
export class ReviewsService {
  private readonly api = inject(ApiService);

  list(page: number, sort: ReviewSort, rating?: number, limit = 10): Observable<ReviewsPage> {
    const params: QueryParams = { page, limit, sort, ...(rating && { rating }) };
    return this.api.get<ApiPagedResponse<Review>>('/reviews', params).pipe(map((r) => ({ items: r.data, meta: r.meta })));
  }
  summary(): Observable<ReviewSummary> { return this.api.get<ApiResponse<ReviewSummary>>('/reviews/summary').pipe(map((r) => r.data)); }
  mine(): Observable<MyReview | null> { return this.api.get<ApiResponse<MyReview | null>>('/reviews/mine').pipe(map((r) => r.data)); }
  create(body: { rating: number; comment: string }): Observable<MyReview> { return this.api.post<ApiResponse<MyReview>>('/reviews', body).pipe(map((r) => r.data)); }
  update(body: { rating?: number; comment?: string }): Observable<MyReview> { return this.api.patch<ApiResponse<MyReview>>('/reviews/mine', body).pipe(map((r) => r.data)); }
  remove(): Observable<unknown> { return this.api.delete('/reviews/mine'); }
}
