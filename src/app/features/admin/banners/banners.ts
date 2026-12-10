import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, of } from 'rxjs';
import { BannerLinkType } from '../../../shared/models/banner';
import { formatDateTime } from '../../../shared/utils/date';
import { localized } from '../../../shared/utils/localized';
import { AdminBannersService, BannerPayload } from '../admin-banners.service';
import { AdminCategoriesService } from '../admin-categories.service';
import { AdminSectorsService } from '../admin-sectors.service';
import { AdminBanner } from '../admin.models';
import { ActionRunner, apiMessage } from '../shared/action-runner';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { fromDateTimeInput, toDateTimeInput } from '../shared/date-input';
import { IMAGE_ACCEPT, checkImage } from '../shared/image-file';
import { PageHeader } from '../shared/page-header';
import { StateBox } from '../shared/state-box';
import { ToastService } from '../shared/toast.service';

type Mode = { kind: 'closed' } | { kind: 'new' } | { kind: 'edit'; id: string };
interface Option { value: string; label: string }

const LINK_TYPES: { value: BannerLinkType; label: string; hint: string }[] = [
  { value: 'none', label: 'من غير زرار', hint: '' },
  { value: 'category', label: 'قسم', hint: '' },
  { value: 'sector', label: 'قطاع', hint: '' },
  { value: 'product', label: 'منتج', hint: 'اكتب الـ slug بتاع المنتج (آخر جزء من رابطه)' },
  { value: 'fitout', label: 'طلب تجهيز', hint: 'اختياري: اختار قطاع عشان الفورم يفتح عليه' },
  { value: 'url', label: 'رابط', hint: 'مسار داخلي يبدأ بـ / أو رابط يبدأ بـ https://' },
];

/** بانرات الرئيسية: قايمة بالترتيب (أسهم) + نموذج + صورة + جدولة (من/إلى). البانر بيظهر بس لو ليه صورة ومفعّل وفي ميعاده. */
@Component({
  selector: 'adm-banners',
  imports: [ReactiveFormsModule, PageHeader, StateBox, ConfirmDialog],
  templateUrl: './banners.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Banners {
  private readonly service = inject(AdminBannersService);
  private readonly toast = inject(ToastService);
  private readonly nn = inject(FormBuilder).nonNullable;
  protected readonly act = new ActionRunner();

  protected readonly label = localized;
  protected readonly day = formatDateTime;
  protected readonly accept = IMAGE_ACCEPT;
  protected readonly linkTypes = LINK_TYPES;

  protected readonly items = signal<AdminBanner[] | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly mode = signal<Mode>({ kind: 'closed' });
  protected readonly deleting = signal<AdminBanner | null>(null);
  protected readonly imageError = signal<string | null>(null);
  protected readonly categories = signal<Option[]>([]);
  protected readonly sectors = signal<Option[]>([]);

  protected readonly editing = computed(() => {
    const m = this.mode();
    return m.kind === 'edit' ? this.items()?.find((b) => b._id === m.id) ?? null : null;
  });

  protected readonly form = this.nn.group({
    titleAr: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    titleEn: ['', Validators.maxLength(120)],
    subtitleAr: ['', Validators.maxLength(200)],
    subtitleEn: ['', Validators.maxLength(200)],
    buttonAr: ['', Validators.maxLength(40)],
    buttonEn: ['', Validators.maxLength(40)],
    linkType: ['none' as BannerLinkType],
    linkValue: [''],
    isActive: [true],
    startsAt: [''],
    endsAt: [''],
  });

  protected readonly linkType = signal<BannerLinkType>('none');
  protected readonly linkHint = computed(() => LINK_TYPES.find((t) => t.value === this.linkType())?.hint ?? '');

  constructor() {
    this.load();
    inject(AdminCategoriesService).list().pipe(catchError(() => of([]))).subscribe((l) => this.categories.set(l.map((c) => ({ value: c.slug, label: localized(c.name) }))));
    inject(AdminSectorsService).list().pipe(catchError(() => of([]))).subscribe((l) => this.sectors.set(l.map((s) => ({ value: s.slug, label: localized(s.name) }))));
    this.form.controls.linkType.valueChanges.subscribe((t) => { this.linkType.set(t); this.form.controls.linkValue.setValue(''); });
  }

  protected load(): void {
    this.loadError.set(null);
    this.service.list().subscribe({
      next: (l) => this.items.set(l),
      error: (e: unknown) => (this.items() ? this.toast.error(apiMessage(e)) : this.loadError.set(apiMessage(e))),
    });
  }

  /** ليه البانر مش ظاهر دلوقتي (لو مش ظاهر) */
  protected whyHidden(b: AdminBanner): string {
    if (b.isLive) return '';
    if (!b.isActive) return 'مخفي';
    if (!b.image) return 'من غير صورة';
    const now = Date.now();
    if (b.startsAt && new Date(b.startsAt).getTime() > now) return 'لسه ميعاده مجاش';
    if (b.endsAt && new Date(b.endsAt).getTime() < now) return 'ميعاده انتهى';
    return 'مش ظاهر';
  }

  // ---------- النموذج ----------
  protected startNew(): void {
    this.act.clearError();
    this.form.reset({ linkType: 'none', isActive: true });
    this.linkType.set('none');
    this.mode.set({ kind: 'new' });
  }

  protected startEdit(b: AdminBanner): void {
    this.act.clearError();
    this.imageError.set(null);
    this.linkType.set(b.linkType);
    this.form.reset({
      titleAr: b.title.ar, titleEn: b.title.en ?? '', subtitleAr: b.subtitle?.ar ?? '', subtitleEn: b.subtitle?.en ?? '',
      buttonAr: b.buttonText?.ar ?? '', buttonEn: b.buttonText?.en ?? '', linkType: b.linkType, linkValue: b.linkValue ?? '',
      isActive: b.isActive, startsAt: toDateTimeInput(b.startsAt), endsAt: toDateTimeInput(b.endsAt),
    });
    this.linkType.set(b.linkType); // reset بيطلّق valueChanges، فنثبّت النوع هنا
    this.form.controls.linkValue.setValue(b.linkValue ?? '', { emitEvent: false });
    this.mode.set({ kind: 'edit', id: b._id });
  }
  protected close(): void { this.mode.set({ kind: 'closed' }); }

  private payload(isNew: boolean): BannerPayload {
    const v = this.form.getRawValue();
    const t = (ar: string, en: string) => (ar.trim() ? { ar: ar.trim(), ...(en.trim() && { en: en.trim() }) } : null);
    const opt = (x: ReturnType<typeof t>) => (x ? x : isNew ? undefined : null); // null بيمسح القيمة القديمة عند التعديل
    return {
      title: { ar: v.titleAr.trim(), ...(v.titleEn.trim() && { en: v.titleEn.trim() }) },
      subtitle: opt(t(v.subtitleAr, v.subtitleEn)),
      buttonText: opt(t(v.buttonAr, v.buttonEn)),
      linkType: v.linkType,
      linkValue: v.linkType === 'none' || !v.linkValue.trim() ? (isNew ? undefined : null) : v.linkValue.trim(),
      isActive: v.isActive,
      startsAt: fromDateTimeInput(v.startsAt),
      endsAt: fromDateTimeInput(v.endsAt),
      ...(isNew && { sortOrder: this.items()?.length ?? 0 }),
    };
  }

  /** نفس شروط الباك على الزرار (لحد ما نتأكد قبل الإرسال) */
  private linkProblem(): string | null {
    const { linkType, linkValue } = this.form.getRawValue();
    const v = linkValue.trim();
    if (['product', 'category', 'sector'].includes(linkType) && !v) return 'اختار أو اكتب وجهة الزرار.';
    if (linkType === 'url' && !/^(\/(?!\/)\S*|https:\/\/\S+)$/.test(v)) return 'الرابط لازم يبدأ بـ / أو https://';
    return null;
  }

  protected save(): void {
    const problem = this.linkProblem();
    if (this.form.invalid || problem) {
      this.form.markAllAsTouched();
      this.act.error.set(problem ?? 'في حقول محتاجة تصحيح.');
      return;
    }
    const m = this.mode();
    if (m.kind === 'new') {
      this.act.run('save', this.service.create(this.payload(true)), {
        ok: 'تم إضافة البانر. ارفع صورته عشان يظهر.', toastError: false,
        done: (b) => { this.items.update((l) => [...(l ?? []), b]); this.startEdit(b); },
      });
    } else if (m.kind === 'edit') {
      this.act.run('save', this.service.update(m.id, this.payload(false)), { ok: 'تم حفظ التعديلات', toastError: false, done: (b) => this.replace(b) });
    }
  }

  private replace(b: AdminBanner): void { this.items.update((l) => (l ?? []).map((x) => (x._id === b._id ? b : x))); }

  // ---------- الصورة ----------
  protected onImage(e: Event): void {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    const b = this.editing();
    if (!file || !b) return;
    const problem = checkImage(file);
    this.imageError.set(problem);
    if (problem) return;
    this.act.run('image', this.service.setImage(b._id, file), { ok: 'تم رفع الصورة', done: (r) => this.replace(r) });
  }

  // ---------- الترتيب والحذف ----------
  protected move(index: number, dir: -1 | 1): void {
    const list = [...(this.items() ?? [])];
    const to = index + dir;
    if (to < 0 || to >= list.length || this.act.busy()) return;
    [list[index], list[to]] = [list[to], list[index]];
    const renumbered = list.map((b, i) => ({ ...b, sortOrder: i }));
    const previous = this.items();
    this.items.set(renumbered);
    this.act.run('reorder', this.service.reorder(renumbered.map((b) => ({ id: b._id, sortOrder: b.sortOrder }))), { failed: () => this.items.set(previous) });
  }

  protected askDelete(b: AdminBanner): void { this.act.clearError(); this.deleting.set(b); }
  protected confirmDelete(): void {
    const b = this.deleting();
    if (!b) return;
    this.act.run('delete', this.service.remove(b._id), {
      ok: 'تم حذف البانر', toastError: false,
      done: () => {
        this.items.update((l) => (l ?? []).filter((x) => x._id !== b._id));
        this.deleting.set(null);
        const m = this.mode();
        if (m.kind === 'edit' && m.id === b._id) this.close();
      },
    });
  }
}
