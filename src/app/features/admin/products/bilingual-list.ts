import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';

export type BilingualGroup = FormGroup<{ ar: FormControl<string>; en: FormControl<string> }>;

/** محرر قايمة نصوص عربي/إنجليزي (خامات، تشطيبات، مكونات). الـ FormArray بيتمرّر من الفورم الأب. */
@Component({
  selector: 'adm-bilingual-list',
  imports: [ReactiveFormsModule],
  template: `
    <div class="adm-bl">
      @for (g of array().controls; track g; let i = $index) {
        <div class="adm-bl-row" [formGroup]="g">
          <input type="text" formControlName="ar" maxlength="200" [placeholder]="placeholder() + ' (عربي)'" [attr.aria-label]="placeholder() + ' ' + (i + 1) + ' عربي'" />
          <input type="text" formControlName="en" maxlength="200" dir="ltr" placeholder="بالإنجليزي (اختياري)" [attr.aria-label]="placeholder() + ' ' + (i + 1) + ' إنجليزي'" />
          <button type="button" class="adm-btn danger" (click)="remove(i)" [attr.aria-label]="'حذف ' + (i + 1)">×</button>
        </div>
      }
      <div class="adm-actions" style="justify-content: flex-start">
        <button type="button" class="adm-btn" [disabled]="array().length >= max()" (click)="add()">+ إضافة</button>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BilingualList {
  readonly array = input.required<FormArray<BilingualGroup>>();
  readonly placeholder = input('عنصر');
  readonly max = input(30);

  protected add(): void { this.array().push(newBilingual()); }
  protected remove(i: number): void { this.array().removeAt(i); }
}

export function newBilingual(ar = '', en = ''): BilingualGroup {
  return new FormGroup({ ar: new FormControl(ar, { nonNullable: true }), en: new FormControl(en, { nonNullable: true }) });
}
