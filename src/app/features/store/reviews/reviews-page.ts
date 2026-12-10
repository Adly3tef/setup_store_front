import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { parseApiError } from '../../../core/api/api-error';
import { AuthService } from '../../../core/auth/auth.service';
import { MyReview, Review, ReviewSummary } from '../../../shared/models/review';
import { StarRating } from '../../../shared/ui/star-rating/star-rating';
import { formatDate } from '../../../shared/utils/date';
import { STORE_PATHS } from '../store-paths';
import { REVIEWS_TEXT } from './reviews.config';
import { ReviewSort, ReviewsService } from './reviews.service';

const LINK_RE = /(https?:\/\/|www\.)/i;

/** صفحة آراء العملاء: ملخص + توزيع النجوم (بيفلتر) + قايمة بعرض المزيد + كتابة/تعديل/مسح تقييمي (عميل بس). */
@Component({
  selector: 'app-reviews-page',
  imports: [ReactiveFormsModule, RouterLink, StarRating],
  templateUrl: './reviews-page.html',
  styleUrl: './reviews-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReviewsPage {
  private readonly service = inject(ReviewsService);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly auth = inject(AuthService);
  protected readonly text = REVIEWS_TEXT;
  protected readonly paths = STORE_PATHS;
  protected readonly day = formatDate;
  protected readonly bars = [5, 4, 3, 2, 1] as const;

  protected readonly loggedIn = this.auth.isLoggedIn;
  protected readonly isCustomer = computed(() => this.auth.user()?.role === 'customer');

  protected readonly summary = signal<ReviewSummary | null>(null);
  protected readonly items = signal<Review[]>([]);
  protected readonly page = signal(1);
  protected readonly pages = signal(1);
  protected readonly sort = signal<ReviewSort>('newest');
  protected readonly rating = signal<number | undefined>(undefined);
  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly more = signal(false);

  protected readonly mine = signal<MyReview | null>(null);
  protected readonly editing = signal(false);
  protected readonly stars = signal(0);
  protected readonly saving = signal(false);
  protected readonly message = signal<{ kind: 'ok' | 'error'; text: string } | null>(null);
  protected readonly comment = this.fb.control('', [Validators.required, Validators.minLength(3), Validators.maxLength(1000)]);
  protected readonly showForm = computed(() => this.isCustomer() && (!this.mine() || this.editing()));

  constructor() {
    this.loadSummary();
    this.loadList(1);
    if (this.isCustomer()) this.loadMine();
  }

  private loadSummary(): void { this.service.summary().subscribe({ next: (s) => this.summary.set(s), error: () => undefined }); }

  private loadMine(): void { this.service.mine().subscribe({ next: (m) => this.mine.set(m), error: () => undefined }); }

  protected loadList(page: number): void {
    if (page === 1) this.state.set('loading'); else this.more.set(true);
    this.service.list(page, this.sort(), this.rating()).subscribe({
      next: (r) => {
        this.items.set(page === 1 ? r.items : [...this.items(), ...r.items]);
        this.page.set(r.meta.page); this.pages.set(r.meta.pages);
        this.state.set('ready'); this.more.set(false);
      },
      error: () => { this.more.set(false); if (page === 1) this.state.set('error'); },
    });
  }

  protected setSort(e: Event): void { this.sort.set((e.target as HTMLSelectElement).value as ReviewSort); this.loadList(1); }
  protected filter(n: number | undefined): void { this.rating.set(this.rating() === n ? undefined : n); this.loadList(1); }
  protected num(n: number): number { return this.summary()?.distribution[String(n) as '1'] ?? 0; }
  protected pct(n: number): number { const s = this.summary(); return s?.count ? Math.round((s.distribution[String(n) as '1'] / s.count) * 100) : 0; }

  protected startEdit(): void {
    const m = this.mine(); if (!m) return;
    this.stars.set(m.rating); this.comment.setValue(m.comment); this.message.set(null); this.editing.set(true);
  }
  protected cancel(): void { this.editing.set(false); this.message.set(null); }

  private fail(err: unknown): void {
    const e = parseApiError(err);
    const text = !e || e.status === 0 ? 'مفيش اتصال بالسيرفر، حاول تاني.'
      : e.status === 409 ? 'عندك تقييم بالفعل، عدّله بدل ما تكتب واحد جديد.'
      : e.status === 429 ? 'حاولت كتير، استنى شوية وجرّب تاني.'
      : e.status === 403 ? this.text.customersOnly
      : e.fieldErrors.some((f) => /link/i.test(f.message)) ? this.text.noLinks
      : 'تعذّر حفظ التقييم، حاول تاني.';
    this.message.set({ kind: 'error', text });
  }

  protected submit(): void {
    const comment = this.comment.value.trim();
    if (!this.stars()) { this.message.set({ kind: 'error', text: this.text.pickRating }); return; }
    if (comment.length < 3 || comment.length > 1000) { this.comment.markAsTouched(); this.message.set({ kind: 'error', text: this.text.commentLen }); return; }
    if (LINK_RE.test(comment)) { this.message.set({ kind: 'error', text: this.text.noLinks }); return; }
    this.saving.set(true); this.message.set(null);
    const body = { rating: this.stars(), comment };
    const req = this.mine() ? this.service.update(body) : this.service.create(body);
    req.subscribe({
      next: (m) => {
        const isNew = !this.mine();
        this.mine.set(m); this.editing.set(false); this.saving.set(false); this.comment.reset('');
        this.message.set({ kind: 'ok', text: isNew ? this.text.published : this.text.updated });
        this.loadSummary(); this.loadList(1);
      },
      error: (e: unknown) => { this.saving.set(false); this.fail(e); },
    });
  }

  protected remove(): void {
    if (!confirm(this.text.deleteConfirm)) return;
    this.saving.set(true);
    this.service.remove().subscribe({
      next: () => { this.mine.set(null); this.stars.set(0); this.saving.set(false); this.message.set({ kind: 'ok', text: this.text.removed }); this.loadSummary(); this.loadList(1); },
      error: (e: unknown) => { this.saving.set(false); this.fail(e); },
    });
  }
}
