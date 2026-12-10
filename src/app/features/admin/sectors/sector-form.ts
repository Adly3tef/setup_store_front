import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { SectorFormField } from '../../../shared/models/sector';
import { localized } from '../../../shared/utils/localized';
import { ADMIN_PATHS } from '../admin-paths';
import { AdminSectorsService, SectorPayload } from '../admin-sectors.service';
import { AdminSector } from '../admin.models';
import { ActionRunner, apiMessage } from '../shared/action-runner';
import { IMAGE_ACCEPT, checkImage } from '../shared/image-file';
import { PageHeader } from '../shared/page-header';
import { StateBox } from '../shared/state-box';
import { FieldGroup, FormFieldsEditor, hasOptions, newField } from './form-fields-editor';

/** إضافة/تعديل قطاع: البيانات الأساسية + الصورة + حقول فورم طلب التجهيز الخاصة بالقطاع. */
@Component({
  selector: 'adm-sector-form',
  imports: [ReactiveFormsModule, RouterLink, PageHeader, StateBox, FormFieldsEditor],
  templateUrl: './sector-form.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SectorForm {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(AdminSectorsService);
  private readonly nn = inject(FormBuilder).nonNullable;
  protected readonly act = new ActionRunner();

  protected readonly listPath = ADMIN_PATHS.sectors;
  protected readonly accept = IMAGE_ACCEPT;
  protected readonly label = localized;

  private readonly idParam = toSignal(this.route.paramMap.pipe(map((p) => p.get('id'))), { initialValue: this.route.snapshot.paramMap.get('id') });
  protected readonly id = computed(() => (this.idParam() && this.idParam() !== 'new' ? this.idParam()! : null));
  protected readonly isNew = computed(() => !this.id());

  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly loadError = signal('');
  protected readonly sector = signal<AdminSector | null>(null);
  protected readonly imageError = signal<string | null>(null);

  protected readonly form = this.nn.group({
    nameAr: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    nameEn: ['', Validators.maxLength(100)],
    slug: ['', Validators.pattern(/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u)],
    descAr: ['', Validators.maxLength(500)],
    descEn: ['', Validators.maxLength(500)],
    isActive: [true],
    fields: this.nn.array<FieldGroup>([]),
  });

  constructor() { this.load(); }

  protected load(): void {
    const id = this.id();
    if (!id) { this.state.set('ready'); return; }
    this.state.set('loading');
    this.service.byId(id).subscribe({
      next: (s) => { this.fill(s); this.state.set('ready'); },
      error: (e: unknown) => { this.loadError.set(apiMessage(e, 'القطاع مش موجود.')); this.state.set('error'); },
    });
  }

  private fill(s: AdminSector): void {
    this.sector.set(s);
    this.form.patchValue({ nameAr: s.name.ar, nameEn: s.name.en ?? '', slug: s.slug, descAr: s.description?.ar ?? '', descEn: s.description?.en ?? '', isActive: s.isActive });
    const fields = this.form.controls.fields as FormArray<FieldGroup>;
    fields.clear();
    const sorted = [...(s.formFields ?? [])].sort((a: SectorFormField, b: SectorFormField) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    for (const f of sorted) fields.push(newField(f));
    this.form.markAsPristine();
  }

  private payload(): SectorPayload {
    const v = this.form.getRawValue();
    const t = (ar: string, en: string) => ({ ar: ar.trim(), ...(en.trim() && { en: en.trim() }) });
    const num = (n: number | null) => (n == null || `${n}` === '' ? undefined : Number(n));

    const formFields = v.fields.map((f, i) => {
      const min = num(f.min), max = num(f.max), maxLength = num(f.maxLength);
      return {
        key: f.key.trim(),
        label: t(f.labelAr, f.labelEn),
        fieldType: f.fieldType,
        isRequired: f.isRequired,
        sortOrder: i,
        ...(hasOptions(f.fieldType) && {
          // لو القيمة فاضية بنستخدم الاسم نفسه كقيمة
          options: f.options.filter((o) => o.labelAr.trim()).map((o) => ({ value: (o.value.trim() || o.labelAr.trim()), label: t(o.labelAr, o.labelEn) })),
        }),
        ...(f.fieldType === 'number' && { ...(min !== undefined && { min }), ...(max !== undefined && { max }), isInteger: f.isInteger }),
        ...((f.fieldType === 'text' || f.fieldType === 'textarea') && maxLength !== undefined && { maxLength }),
      };
    });

    return {
      name: t(v.nameAr, v.nameEn),
      isActive: v.isActive,
      ...(v.descAr.trim() && { description: t(v.descAr, v.descEn) }),
      formFields,
      ...(this.isNew() && v.slug.trim() && { slug: v.slug.trim() }),
    };
  }

  /** أخطاء الحقول اللي مفيش لها رسالة جوّا الفورم (بنفحصها قبل الإرسال) */
  private fieldsProblem(): string | null {
    const keys = new Set<string>();
    for (const [i, f] of this.form.getRawValue().fields.entries()) {
      const n = i + 1;
      if (!f.labelAr.trim()) return `حقل ${n}: اكتب اسم الحقل.`;
      if (!/^[a-z][a-zA-Z0-9_]*$/.test(f.key.trim())) return `حقل ${n}: المفتاح لازم يبدأ بحرف إنجليزي صغير (حروف وأرقام و _ بس).`;
      if (keys.has(f.key.trim())) return `حقل ${n}: المفتاح «${f.key}» مكرر.`;
      keys.add(f.key.trim());
      if (hasOptions(f.fieldType) && !f.options.some((o) => o.labelAr.trim())) return `حقل ${n}: ضيف اختيار واحد على الأقل.`;
      if (f.fieldType === 'number' && f.min != null && f.max != null && Number(f.min) > Number(f.max)) return `حقل ${n}: أقل قيمة أكبر من أكبر قيمة.`;
    }
    return null;
  }

  protected save(): void {
    const problem = this.fieldsProblem();
    if (this.form.invalid || problem) {
      this.form.markAllAsTouched();
      this.act.error.set(problem ?? 'في حقول محتاجة تصحيح (متعلّمة بالأحمر).');
      return;
    }
    const payload = this.payload();
    if (this.isNew()) {
      this.act.run('save', this.service.create(payload), {
        ok: 'تم إضافة القطاع. تقدر ترفع صورته دلوقتي.', toastError: false,
        done: (s) => { this.form.markAsPristine(); void this.router.navigate([ADMIN_PATHS.sector(s._id)], { replaceUrl: true }); },
      });
    } else {
      this.act.run('save', this.service.update(this.id()!, payload), { ok: 'تم حفظ القطاع', toastError: false, done: (s) => this.fill({ ...s, image: this.sector()?.image ?? s.image }) });
    }
  }

  protected onImage(e: Event): void {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    const id = this.id();
    if (!file || !id) return;
    const problem = checkImage(file);
    this.imageError.set(problem);
    if (problem) return;
    this.act.run('image', this.service.setImage(id, file), { ok: 'تم رفع الصورة', done: (s) => this.sector.update((c) => (c ? { ...c, image: s.image } : s)) });
  }
  protected removeImage(): void {
    const id = this.id();
    if (id) this.act.run('image', this.service.removeImage(id), { ok: 'تم حذف الصورة', done: (s) => this.sector.update((c) => (c ? { ...c, image: s.image } : s)) });
  }

  protected invalid(name: string): boolean {
    const c = this.form.get(name);
    return !!c && c.touched && c.invalid;
  }
  protected readonly title = computed(() => (this.isNew() ? 'قطاع جديد' : this.label(this.sector()?.name) || 'تعديل القطاع'));
}
