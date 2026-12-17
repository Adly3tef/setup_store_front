import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { formatEgp } from '../../../shared/utils/money';
import { localized } from '../../../shared/utils/localized';
import { AdminCategoriesService, CategoryPayload } from '../admin-categories.service';
import { AdminCategory } from '../admin.models';
import { ActionRunner, apiMessage } from '../shared/action-runner';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { IMAGE_ACCEPT, checkImage } from '../shared/image-file';
import { PageHeader } from '../shared/page-header';
import { StateBox } from '../shared/state-box';
import { ToastService } from '../shared/toast.service';

type Mode = { kind: 'closed' } | { kind: 'new' } | { kind: 'edit'; id: string };

/**
 * أقسام المنتجات في صفحة واحدة: القايمة (الترتيب بالأسهم) + نموذج إضافة/تعديل + الصورة + الحذف.
 * الحذف مرفوض من الباك لو القسم فيه منتجات (بنعرض رسالته).
 */
@Component({
  selector: 'adm-categories',
  imports: [ReactiveFormsModule, PageHeader, StateBox, ConfirmDialog],
  templateUrl: './categories.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Categories {
  private readonly service = inject(AdminCategoriesService);
  private readonly toast = inject(ToastService);
  protected readonly act = new ActionRunner();

  protected readonly label = localized;
  protected readonly accept = IMAGE_ACCEPT;

  protected readonly items = signal<AdminCategory[] | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly mode = signal<Mode>({ kind: 'closed' });
  protected readonly deleting = signal<AdminCategory | null>(null);
  protected readonly imageError = signal<string | null>(null);

  // ---------- تعديل أسعار القسم ----------
  protected readonly priceTarget = signal<AdminCategory | null>(null);
  protected readonly priceMode = signal<'fixed' | 'percent'>('fixed');
  protected readonly priceAmount = signal<number | null>(null); // بالجنيه
  protected readonly pricePercent = signal<number | null>(null); // نسبة مئوية (10 = +10%)
  protected readonly priceIncludeDiscount = signal(true);
  protected readonly priceMatched = signal<number | null>(null); // عدد المنتجات اللي هتتأثر
  protected readonly priceChecking = signal(false);
  protected readonly format = formatEgp;
  /** المبلغ بالقرش (رقم صحيح) أو null لو الإدخال غلط/صفر */
  protected readonly pricePiasters = computed(() => {
    const v = this.priceAmount();
    if (v === null || !Number.isFinite(v)) return null;
    const p = Math.round(v * 100);
    return p === 0 ? null : p;
  });
  /** النسبة (بحد أقصى خانتين عشريتين) أو null لو الإدخال غلط/صفر/خارج الحدود */
  protected readonly percentValue = computed(() => {
    const v = this.pricePercent();
    if (v === null || !Number.isFinite(v)) return null;
    const p = Math.round(v * 100) / 100;
    return p === 0 || p < -99.99 || p > 1000 ? null : p;
  });
  /** هل المدخل الحالي صالح للتطبيق (حسب النوع المختار) */
  protected readonly priceValid = computed(() => (this.priceMode() === 'percent' ? this.percentValue() !== null : this.pricePiasters() !== null));
  /** زيادة ولا تخفيض (للرسالة) */
  protected readonly priceIsIncrease = computed(() => (this.priceMode() === 'percent' ? (this.percentValue() ?? 0) > 0 : (this.pricePiasters() ?? 0) > 0));

  protected readonly editing = computed(() => {
    const m = this.mode();
    return m.kind === 'edit' ? this.items()?.find((c) => c._id === m.id) ?? null : null;
  });

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nameAr: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    nameEn: ['', Validators.maxLength(100)],
    slug: ['', Validators.pattern(/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u)],
    descAr: ['', Validators.maxLength(500)],
    descEn: ['', Validators.maxLength(500)],
    isActive: [true],
    showInNavbar: [true],
  });

  constructor() { this.load(); }

  protected load(): void {
    this.loadError.set(null);
    this.service.list().subscribe({
      next: (list) => this.items.set(list),
      error: (err: unknown) => { if (!this.items()) this.loadError.set(apiMessage(err)); else this.toast.error(apiMessage(err)); },
    });
  }

  // ---------- النموذج ----------
  protected startNew(): void {
    this.act.clearError();
    this.form.reset({ nameAr: '', nameEn: '', slug: '', descAr: '', descEn: '', isActive: true, showInNavbar: true });
    this.form.controls.slug.enable();
    this.mode.set({ kind: 'new' });
  }

  protected startEdit(c: AdminCategory): void {
    this.act.clearError();
    this.imageError.set(null);
    this.form.reset({
      nameAr: c.name.ar, nameEn: c.name.en ?? '', slug: c.slug, descAr: c.description?.ar ?? '', descEn: c.description?.en ?? '',
      isActive: c.isActive, showInNavbar: c.showInNavbar,
    });
    this.form.controls.slug.disable(); // تغيير الرابط بيكسر الروابط القديمة، فمش بنعدّله من هنا
    this.mode.set({ kind: 'edit', id: c._id });
  }

  protected close(): void { this.mode.set({ kind: 'closed' }); }

  protected save(): void {
    if (this.form.invalid) return this.form.markAllAsTouched();
    const v = this.form.getRawValue();
    const payload: CategoryPayload = {
      name: { ar: v.nameAr.trim(), ...(v.nameEn.trim() && { en: v.nameEn.trim() }) },
      isActive: v.isActive,
      showInNavbar: v.showInNavbar,
      ...(v.descAr.trim() && { description: { ar: v.descAr.trim(), ...(v.descEn.trim() && { en: v.descEn.trim() }) } }),
    };
    const m = this.mode();
    if (m.kind === 'new') {
      if (v.slug.trim()) payload.slug = v.slug.trim();
      payload.sortOrder = this.items()?.length ?? 0;
      this.act.run('save', this.service.create(payload), {
        ok: 'تم إضافة القسم', toastError: false,
        // بنفتح القسم الجديد للتعديل عشان تقدر ترفع صورته على طول
        done: (c) => { this.items.update((l) => [...(l ?? []), c]); this.startEdit(c); },
      });
    } else if (m.kind === 'edit') {
      this.act.run('save', this.service.update(m.id, payload), {
        ok: 'تم حفظ التعديلات', toastError: false,
        done: (c) => this.replace(c),
      });
    }
  }

  private replace(c: AdminCategory): void {
    this.items.update((l) => (l ?? []).map((x) => (x._id === c._id ? c : x)));
  }

  // ---------- الصورة ----------
  protected onImage(e: Event): void {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    const c = this.editing();
    if (!file || !c) return;
    const problem = checkImage(file);
    this.imageError.set(problem);
    if (problem) return;
    this.act.run('image', this.service.setImage(c._id, file), { ok: 'تم رفع الصورة', done: (r) => this.replace(r) });
  }

  protected removeImage(): void {
    const c = this.editing();
    if (c) this.act.run('image', this.service.removeImage(c._id), { ok: 'تم حذف الصورة', done: (r) => this.replace(r) });
  }

  // ---------- الترتيب ----------
  protected move(index: number, dir: -1 | 1): void {
    const list = [...(this.items() ?? [])];
    const to = index + dir;
    if (to < 0 || to >= list.length || this.act.busy()) return;
    [list[index], list[to]] = [list[to], list[index]];
    const renumbered = list.map((c, i) => ({ ...c, sortOrder: i }));
    const previous = this.items();
    this.items.set(renumbered); // تحديث فوري، ونرجّع لو الباك رفض
    this.act.run('reorder', this.service.reorder(renumbered.map((c) => ({ id: c._id, sortOrder: c.sortOrder }))), {
      failed: () => this.items.set(previous),
    });
  }

  // ---------- تعديل أسعار القسم ----------
  protected askPrices(c: AdminCategory): void {
    this.act.clearError();
    this.priceMode.set('fixed');
    this.priceAmount.set(null);
    this.pricePercent.set(null);
    this.priceIncludeDiscount.set(true);
    this.priceMatched.set(null);
    this.priceTarget.set(c);
    this.priceChecking.set(true);
    // عدّ المنتجات بس (من غير تغيير) عشان نعرض الرقم في رسالة التأكيد
    this.service.adjustPrices(c._id, { amount: 100, dryRun: true }).subscribe({
      next: (r) => { this.priceMatched.set(r.matched); this.priceChecking.set(false); },
      error: () => { this.priceMatched.set(0); this.priceChecking.set(false); },
    });
  }

  protected onPriceInput(e: Event): void {
    const raw = (e.target as HTMLInputElement).value.trim();
    this.priceAmount.set(raw === '' ? null : Number(raw));
  }

  protected onPercentInput(e: Event): void {
    const raw = (e.target as HTMLInputElement).value.trim();
    this.pricePercent.set(raw === '' ? null : Number(raw));
  }

  protected setPriceMode(mode: 'fixed' | 'percent'): void {
    this.act.clearError();
    this.priceMode.set(mode);
  }

  protected confirmPrices(): void {
    const c = this.priceTarget();
    if (!c || !this.priceValid()) return;
    const includeDiscount = this.priceIncludeDiscount();
    const payload = this.priceMode() === 'percent'
      ? { type: 'percent' as const, percent: this.percentValue()!, includeDiscount }
      : { type: 'fixed' as const, amount: this.pricePiasters()!, includeDiscount };
    this.act.run('prices', this.service.adjustPrices(c._id, payload), {
      toastError: false,
      done: (r) => {
        this.toast.success(`تم تعديل أسعار ${r.modified ?? r.matched} منتج في القسم`);
        this.priceTarget.set(null);
      },
    });
  }

  // ---------- الحذف ----------
  protected askDelete(c: AdminCategory): void { this.act.clearError(); this.deleting.set(c); }
  protected confirmDelete(): void {
    const c = this.deleting();
    if (!c) return;
    this.act.run('delete', this.service.remove(c._id), {
      ok: 'تم حذف القسم', toastError: false,
      done: () => {
        this.items.update((l) => (l ?? []).filter((x) => x._id !== c._id));
        this.deleting.set(null);
        const m = this.mode();
        if (m.kind === 'edit' && m.id === c._id) this.close();
      },
    });
  }
}
