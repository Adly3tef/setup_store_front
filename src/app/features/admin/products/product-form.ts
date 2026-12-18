import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { DirectUploadRef } from '../../../core/api/direct-upload.service';
import { localized } from '../../../shared/utils/localized';
import { ADMIN_PATHS } from '../admin-paths';
import { AdminCategoriesService } from '../admin-categories.service';
import { AdminProductsService, ProductImage, ProductPayload } from '../admin-products.service';
import { AdminCategory, AdminProduct, AdminSectorRef } from '../admin.models';
import { ActionRunner, apiMessage } from '../shared/action-runner';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { fromDateInput, toDateInput } from '../shared/date-input';
import { IMAGE_ACCEPT, checkImage } from '../shared/image-file';
import { PageHeader } from '../shared/page-header';
import { StateBox } from '../shared/state-box';
import { ToastService } from '../shared/toast.service';
import { BilingualGroup, BilingualList, newBilingual } from './bilingual-list';
import { ProductImages } from './product-images';

type SpecGroup = FormGroup<{ labelAr: FormControl<string>; labelEn: FormControl<string>; valueAr: FormControl<string>; valueEn: FormControl<string> }>;

const egpToPiasters = (egp: number | string | null | undefined): number => Math.round(Number(egp) * 100);
const piastersToEgp = (p: number | null | undefined): number | null => (p == null ? null : p / 100);

/** سعر الخصم لازم يكون أقل من السعر الأصلي (زي الباك) */
function discountBelowPrice(group: AbstractControl): ValidationErrors | null {
  const price = Number(group.get('price')?.value);
  const discount = group.get('discountPrice')?.value;
  return discount != null && discount !== '' && price > 0 && Number(discount) >= price ? { discountTooHigh: true } : null;
}

/** إضافة/تعديل منتج (نفس الشاشة). الصور بتتفتح بعد أول حفظ لأن الباك بيرفعها على منتج موجود. */
@Component({
  selector: 'adm-product-form',
  imports: [ReactiveFormsModule, RouterLink, PageHeader, StateBox, ConfirmDialog, BilingualList, ProductImages],
  templateUrl: './product-form.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductForm {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(AdminProductsService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly nn = this.fb.nonNullable;
  protected readonly act = new ActionRunner();

  protected readonly listPath = ADMIN_PATHS.products;
  protected readonly label = localized;

  /** id المنتج في الرابط، أو null = منتج جديد */
  protected readonly id = toSignal(this.route.paramMap.pipe(map((p) => p.get('id'))), { initialValue: this.route.snapshot.paramMap.get('id') });
  protected readonly isNew = computed(() => this.id() === 'new' || !this.id());
  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly loadError = signal('');
  protected readonly product = signal<AdminProduct | null>(null);
  protected readonly images = signal<ProductImage[]>([]);
  protected readonly confirmDelete = signal(false);

  // ---- صور المنتج الجديد: بتتختار هنا وتتبعت مع المنتج في طلب واحد ----
  protected readonly pending = signal<{ file: File; preview: string }[]>([]);
  protected readonly pendingError = signal<string | null>(null);
  protected readonly maxImages = 10;
  protected readonly imageAccept = IMAGE_ACCEPT;
  private readonly uploadedRefs = new Map<File, DirectUploadRef>(); // اللي اترفع فعلاً (للمحاولة التانية لو الحفظ فشل)

  protected readonly categories = signal<AdminCategory[]>([]);
  protected readonly sectors = signal<AdminSectorRef[]>([]);

  protected readonly threshold = this.nn.control<number>(3, [Validators.required, Validators.min(0), Validators.max(1000), Validators.pattern(/^\d+$/)]);

  protected readonly form = this.nn.group(
    {
      nameAr: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
      nameEn: ['', Validators.maxLength(150)],
      sku: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9][A-Za-z0-9._-]{1,39}$/)]],
      slug: ['', Validators.pattern(/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u)],
      category: ['', Validators.required],
      sectors: this.nn.control<string[]>([]),
      descAr: ['', Validators.maxLength(2000)],
      descEn: ['', Validators.maxLength(2000)],
      status: ['active' as 'active' | 'inactive'],
      isFeatured: [false],
      price: this.nn.control<number | null>(null, [Validators.required, Validators.min(0.01)]),
      discountPrice: this.nn.control<number | null>(null, Validators.min(0.01)),
      discountStartsAt: [''],
      discountEndsAt: [''],
      stock: this.nn.control<number | null>(0, [Validators.required, Validators.min(0)]),
      maxQtyPerOrder: this.nn.control<number | null>(10, [Validators.min(1), Validators.max(100)]),
      length: this.nn.control<number | null>(null, Validators.min(0)),
      width: this.nn.control<number | null>(null, Validators.min(0)),
      height: this.nn.control<number | null>(null, Validators.min(0)),
      unit: ['cm' as 'mm' | 'cm' | 'm'],
      materials: this.nn.array<BilingualGroup>([]),
      finishes: this.nn.array<BilingualGroup>([]),
      components: this.nn.array<BilingualGroup>([]),
      specs: this.nn.array<SpecGroup>([]),
    },
    { validators: discountBelowPrice },
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.pending().forEach((p) => URL.revokeObjectURL(p.preview)));
    // القوايم المساعدة (الأقسام والقطاعات). لو فشلت الفورم يفضل شغال بس من غير اختيارات.
    inject(AdminCategoriesService).list().pipe(catchError(() => of<AdminCategory[]>([]))).subscribe((l) => this.categories.set(l));
    this.service.sectors().pipe(catchError(() => of<AdminSectorRef[]>([]))).subscribe((l) => this.sectors.set(l));
    this.load();
  }

  protected load(): void {
    if (this.isNew()) { this.state.set('ready'); return; }
    this.state.set('loading');
    this.service.byId(this.id()!).subscribe({
      next: (p) => { this.fill(p); this.state.set('ready'); },
      error: (err: unknown) => { this.loadError.set(apiMessage(err, 'المنتج مش موجود.')); this.state.set('error'); },
    });
  }

  private fill(p: AdminProduct): void {
    this.product.set(p);
    this.threshold.setValue(p.lowStockThreshold ?? 3);
    this.images.set(p.images ?? []);
    const cat = typeof p.category === 'object' ? p.category?._id : p.category;
    const secIds = (p.sectors ?? []).map((s) => (typeof s === 'string' ? s : s._id));
    this.form.patchValue({
      nameAr: p.name.ar, nameEn: p.name.en ?? '', sku: p.sku ?? '', slug: p.slug, category: cat ?? '', sectors: secIds,
      descAr: p.description?.ar ?? '', descEn: p.description?.en ?? '', status: p.status, isFeatured: !!p.isFeatured,
      price: piastersToEgp(p.price), discountPrice: piastersToEgp(p.discountPrice),
      discountStartsAt: toDateInput(p.discountStartsAt), discountEndsAt: toDateInput(p.discountEndsAt),
      stock: p.stock, maxQtyPerOrder: p.maxQtyPerOrder ?? 10,
      length: p.dimensions?.length ?? null, width: p.dimensions?.width ?? null, height: p.dimensions?.height ?? null, unit: p.dimensions?.unit ?? 'cm',
    });
    const fillList = (arr: FormArray<BilingualGroup>, list: { ar: string; en?: string }[] | undefined) => {
      arr.clear();
      for (const t of list ?? []) arr.push(newBilingual(t.ar, t.en ?? ''));
    };
    fillList(this.form.controls.materials, p.materials);
    fillList(this.form.controls.finishes, p.finishes);
    fillList(this.form.controls.components, p.components);
    this.form.controls.specs.clear();
    for (const s of p.specifications ?? []) this.form.controls.specs.push(this.newSpec(s.label.ar, s.label.en, s.value.ar, s.value.en));
    this.form.markAsPristine();
  }

  protected newSpec(labelAr = '', labelEn = '', valueAr = '', valueEn = ''): SpecGroup {
    return new FormGroup({
      labelAr: new FormControl(labelAr, { nonNullable: true }), labelEn: new FormControl(labelEn ?? '', { nonNullable: true }),
      valueAr: new FormControl(valueAr, { nonNullable: true }), valueEn: new FormControl(valueEn ?? '', { nonNullable: true }),
    });
  }
  protected addSpec(): void { this.form.controls.specs.push(this.newSpec()); }
  protected removeSpec(i: number): void { this.form.controls.specs.removeAt(i); }

  protected toggleSector(id: string, e: Event): void {
    const checked = (e.target as HTMLInputElement).checked;
    const current = this.form.controls.sectors.value;
    this.form.controls.sectors.setValue(checked ? [...current, id] : current.filter((x) => x !== id));
    this.form.markAsDirty();
  }

  // ---------- الحفظ ----------
  private payload(): ProductPayload {
    const v = this.form.getRawValue();
    const t = (ar: string, en: string) => ({ ar: ar.trim(), ...(en.trim() && { en: en.trim() }) });
    const list = (arr: BilingualGroup[]) => arr.map((g) => g.getRawValue()).filter((x) => x.ar.trim()).map((x) => t(x.ar, x.en));
    const dims = { length: v.length, width: v.width, height: v.height };
    const hasDims = Object.values(dims).some((n) => n != null && `${n}` !== '');

    return {
      name: t(v.nameAr, v.nameEn),
      sku: v.sku.trim(),
      category: v.category,
      sectors: v.sectors,
      price: egpToPiasters(v.price),
      // null بيمسح الخصم
      discountPrice: v.discountPrice == null || `${v.discountPrice}` === '' ? null : egpToPiasters(v.discountPrice),
      discountStartsAt: fromDateInput(v.discountStartsAt),
      discountEndsAt: fromDateInput(v.discountEndsAt, true),
      stock: Number(v.stock),
      ...(v.maxQtyPerOrder != null && `${v.maxQtyPerOrder}` !== '' && { maxQtyPerOrder: Number(v.maxQtyPerOrder) }),
      status: v.status,
      isFeatured: v.isFeatured,
      ...(v.descAr.trim() && { description: t(v.descAr, v.descEn) }),
      ...(hasDims && {
        dimensions: {
          ...(dims.length != null && { length: Number(dims.length) }),
          ...(dims.width != null && { width: Number(dims.width) }),
          ...(dims.height != null && { height: Number(dims.height) }),
          unit: v.unit,
        },
      }),
      materials: list(this.form.controls.materials.controls),
      finishes: list(this.form.controls.finishes.controls),
      components: list(this.form.controls.components.controls),
      specifications: v.specs
        .filter((s) => s.labelAr.trim() && s.valueAr.trim())
        .map((s) => ({ label: t(s.labelAr, s.labelEn), value: t(s.valueAr, s.valueEn) })),
      // الرابط بيتحدد مرة واحدة عند الإنشاء ومبيتغيّرش بعد كده (الروابط القديمة)
      ...(this.isNew() && v.slug.trim() && { slug: v.slug.trim() }),
    };
  }

  protected saveThreshold(): void {
    if (this.threshold.invalid) return;
    this.act.run('threshold', this.service.setLowStockThreshold(this.id()!, Number(this.threshold.value)), { ok: 'اتحفظ حد التنبيه' });
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.act.error.set('في حقول محتاجة تصحيح (متعلّمة بالأحمر).');
      return;
    }
    const payload = this.payload();
    if (this.isNew()) {
      const files = this.pending().map((p) => p.file);
      this.act.run('save', this.service.createWithImages(payload, files, this.uploadedRefs), {
        ok: 'تم إضافة المنتج', toastError: false,
        done: (p) => { this.form.markAsPristine(); void this.router.navigate([ADMIN_PATHS.product(p._id)], { replaceUrl: true }); },
      });
    } else {
      this.act.run('save', this.service.update(this.id()!, payload), {
        ok: 'تم حفظ المنتج', toastError: false,
        done: (p) => { this.fill({ ...p, images: this.images() as AdminProduct['images'] }); this.reloadSilently(); },
      });
    }
  }

  /** الـ PATCH مبيرجّعش populate للقسم/القطاعات، فنحمّل المنتج تاني بهدوء */
  private reloadSilently(): void {
    this.service.byId(this.id()!).subscribe({ next: (p) => this.fill(p), error: (e: unknown) => this.toast.error(apiMessage(e)) });
  }

  protected onImages(list: ProductImage[]): void { this.images.set(list); }

  protected onPickPending(e: Event): void {
    const input = e.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length) return;
    const room = this.maxImages - this.pending().length;
    const problem = files.map(checkImage).find((p) => p) ?? (files.length > room ? `تقدر تضيف ${room} صورة كمان بس.` : null);
    this.pendingError.set(problem);
    if (problem) return;
    this.pending.update((list) => [...list, ...files.map((file) => ({ file, preview: URL.createObjectURL(file) }))]);
  }

  protected removePending(item: { file: File; preview: string }): void {
    URL.revokeObjectURL(item.preview);
    this.uploadedRefs.delete(item.file);
    this.pending.update((list) => list.filter((p) => p !== item));
  }

  protected makePendingMain(item: { file: File; preview: string }): void {
    this.pending.update((list) => [item, ...list.filter((p) => p !== item)]);
  }

  protected remove(): void {
    this.act.run('delete', this.service.remove(this.id()!), {
      ok: 'تم حذف المنتج', toastError: false,
      done: () => { this.form.markAsPristine(); void this.router.navigate([ADMIN_PATHS.products]); },
    });
  }

  protected invalid(name: string): boolean {
    const c = this.form.get(name);
    return !!c && c.touched && c.invalid;
  }

  protected readonly title = computed(() => (this.isNew() ? 'منتج جديد' : this.label(this.product()?.name) || 'تعديل المنتج'));
  protected readonly selectedSectors = computed(() => this.form.controls.sectors.value);
}
