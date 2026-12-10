import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { FormFieldType, SectorFormField } from '../../../shared/models/sector';

export type OptionGroup = FormGroup<{ value: FormControl<string>; labelAr: FormControl<string>; labelEn: FormControl<string> }>;
export type FieldGroup = FormGroup<{
  key: FormControl<string>;
  labelAr: FormControl<string>;
  labelEn: FormControl<string>;
  fieldType: FormControl<FormFieldType>;
  isRequired: FormControl<boolean>;
  min: FormControl<number | null>;
  max: FormControl<number | null>;
  maxLength: FormControl<number | null>;
  isInteger: FormControl<boolean>;
  options: FormArray<OptionGroup>;
}>;

export const FIELD_TYPES: { value: FormFieldType; label: string }[] = [
  { value: 'text', label: 'نص قصير' },
  { value: 'textarea', label: 'نص طويل' },
  { value: 'number', label: 'رقم' },
  { value: 'select', label: 'اختيار واحد' },
  { value: 'multiselect', label: 'اختيار متعدد' },
  { value: 'boolean', label: 'نعم / لا' },
];

export const hasOptions = (t: FormFieldType) => t === 'select' || t === 'multiselect';

export function newOption(value = '', labelAr = '', labelEn = ''): OptionGroup {
  const nn = { nonNullable: true } as const;
  return new FormGroup({ value: new FormControl(value, nn), labelAr: new FormControl(labelAr, nn), labelEn: new FormControl(labelEn, nn) });
}

/** بيعمل حقل جديد (أو من حقل موجود جاي من الباك) */
export function newField(f?: SectorFormField, fallbackKey = ''): FieldGroup {
  const nn = { nonNullable: true } as const;
  const g: FieldGroup = new FormGroup({
    key: new FormControl(f?.key ?? fallbackKey, nn),
    labelAr: new FormControl(f?.label.ar ?? '', nn),
    labelEn: new FormControl(f?.label.en ?? '', nn),
    fieldType: new FormControl<FormFieldType>(f?.fieldType ?? 'text', nn),
    isRequired: new FormControl(!!f?.isRequired, nn),
    min: new FormControl<number | null>(f?.min ?? null),
    max: new FormControl<number | null>(f?.max ?? null),
    maxLength: new FormControl<number | null>(f?.maxLength ?? null),
    isInteger: new FormControl(!!(f as { isInteger?: boolean } | undefined)?.isInteger, nn),
    options: new FormArray<OptionGroup>((f?.options ?? []).map((o) => newOption(o.value, o.label.ar, o.label.en ?? ''))),
  });
  return g;
}

/**
 * محرر حقول فورم القطاع: ترتيب بالأسهم، نوع الحقل، الاختيارات (للاختيار الواحد/المتعدد)،
 * وحدود الرقم/الطول. الـ FormArray بييجي من الفورم الأب وهو اللي بيحتفظ بالقيم.
 */
@Component({
  selector: 'adm-form-fields-editor',
  imports: [ReactiveFormsModule],
  templateUrl: './form-fields-editor.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormFieldsEditor {
  readonly fields = input.required<FormArray<FieldGroup>>();

  protected readonly types = FIELD_TYPES;
  protected readonly hasOptions = hasOptions;

  protected badKey(g: FieldGroup): boolean { return g.controls.key.touched && !/^[a-z][a-zA-Z0-9_]*$/.test(g.controls.key.value); }

  protected add(): void {
    const arr = this.fields();
    const used = new Set(arr.controls.map((c) => c.controls.key.value));
    let n = arr.length + 1;
    while (used.has(`field${n}`)) n++;
    arr.push(newField(undefined, `field${n}`));
  }
  protected remove(i: number): void { this.fields().removeAt(i); }
  protected move(i: number, dir: -1 | 1): void {
    const arr = this.fields();
    const to = i + dir;
    if (to < 0 || to >= arr.length) return;
    const g = arr.at(i);
    arr.removeAt(i);
    arr.insert(to, g);
    arr.markAsDirty();
  }
  protected addOption(g: FieldGroup): void { g.controls.options.push(newOption()); }
  protected removeOption(g: FieldGroup, i: number): void { g.controls.options.removeAt(i); }
}
