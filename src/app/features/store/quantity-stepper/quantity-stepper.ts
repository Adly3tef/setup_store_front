import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** اختيار كمية بزرارين +/−. الحد الأدنى 1 والأقصى من الخارج. بيطلّع الكمية الجديدة بس (القيمة بتفضل بتاعة الأب). */
@Component({
  selector: 'app-quantity-stepper',
  templateUrl: './quantity-stepper.html',
  styleUrl: './quantity-stepper.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuantityStepper {
  readonly value = input.required<number>();
  readonly max = input.required<number>();
  readonly disabled = input(false);
  /** اسم المنتج للقارئ الصوتي (اختياري) */
  readonly label = input('');

  readonly valueChange = output<number>();

  protected step(delta: number): void {
    const next = Math.min(this.max(), Math.max(1, this.value() + delta));
    if (next !== this.value()) this.valueChange.emit(next);
  }
}
