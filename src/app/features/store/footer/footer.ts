import { ChangeDetectionStrategy, Component, computed, HostListener, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { STORE_NAME } from '../../../core/config/store';
import { Category } from '../../../shared/models/category';
import { safeUrl, whatsappUrl } from '../../../shared/utils/contact-links';
import { localized } from '../../../shared/utils/localized';
import { CatalogService } from '../catalog.service';
import { STORE_PATHS } from '../store-paths';

const SOCIAL: { key: 'facebook' | 'instagram' | 'youtube' | 'tiktok'; label: string }[] = [
  { key: 'facebook', label: 'فيسبوك' },
  { key: 'instagram', label: 'إنستجرام' },
  { key: 'youtube', label: 'يوتيوب' },
  { key: 'tiktok', label: 'تيك توك' },
];

/** الفوتر: نبذة + روابط سريعة + الأقسام + التواصل والسوشيال (من إعدادات الموقع، وأي حقل فاضي بيتخفى). */
@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  templateUrl: './footer.html',
  styleUrl: './footer.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Footer {
  private readonly catalog = inject(CatalogService);
  private readonly settings = toSignal(this.catalog.settings().pipe(catchError(() => of(null))), { initialValue: null });
  private readonly cats = toSignal(this.catalog.categories().pipe(catchError(() => of<Category[]>([]))), { initialValue: [] as Category[] });

  protected readonly categoryPath = STORE_PATHS.category;
  protected readonly label = localized;
  protected readonly year = new Date().getFullYear();

  protected readonly quick = [
    { label: 'الرئيسية', path: STORE_PATHS.home },
    { label: 'كل المنتجات', path: STORE_PATHS.store },
    { label: 'العروض', path: STORE_PATHS.offers },
    { label: 'تجهيز المنشآت', path: STORE_PATHS.fitout },
    { label: 'آراء العملاء', path: STORE_PATHS.reviews },
    { label: 'حسابي', path: STORE_PATHS.account },
  ] as const;
  protected readonly legal = [
    { label: 'تواصل معنا', path: STORE_PATHS.contact },
    { label: 'الشروط والأحكام', path: STORE_PATHS.terms },
    { label: 'سياسة الخصوصية', path: STORE_PATHS.privacy },
  ] as const;

  protected readonly categories = computed(() => this.cats().slice(0, 6));
  protected readonly name = computed(() => localized(this.settings()?.companyName, STORE_NAME));
  protected readonly about = computed(() => localized(this.settings()?.about));
  protected readonly phone = computed(() => this.settings()?.phone?.trim() || null);
  protected readonly wa = computed(() => whatsappUrl(this.settings()?.whatsapp));
  protected readonly address = computed(() => localized(this.settings()?.address) || null);
  protected readonly hours = computed(() => localized(this.settings()?.workingHours) || null);
  protected readonly email = computed(() => this.settings()?.email?.trim() || null);
  protected readonly hasContact = computed(() => !!(this.phone() || this.wa() || this.address() || this.email() || this.hours()));
  protected readonly social = computed(() =>
    SOCIAL.map((s) => ({ label: s.label, url: safeUrl(this.settings()?.social?.[s.key]) })).filter((s): s is { label: string; url: string } => !!s.url),
  );

  protected readonly scrolled = signal(false);

  @HostListener('window:scroll')
  protected onScroll(): void {
    const past = window.scrollY > 700;
    if (past !== this.scrolled()) this.scrolled.set(past);
  }

  protected toTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
