import { Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { normalizePhone } from '../../../shared/utils/phone';
import { egPhone, emailRequired, matchesField } from '../../../shared/validators/form.validators';
import { AuthFormBase } from '../auth-form.base';
import { STRENGTH_LABELS, hasLettersAndDigits, hasMinLength, passwordStrength } from './password-strength';

/** فورم إنشاء حساب (/register). القالب: register.html — الستايل: register.css */
@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrls: ['../auth-form.css', './register.css'],
  host: { '[class.active]': 'active()', '[attr.inert]': "active() ? null : ''" },
})
export class Register extends AuthFormBase {
  protected readonly mode = 'register' as const;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    phone: ['', [egPhone]],
    email: ['', [emailRequired]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    confirm: ['', [Validators.required, matchesField('password')]],
    terms: [false, [Validators.requiredTrue]],
  });

  // ----- قوة كلمة المرور -----
  private readonly pw = toSignal(this.form.controls.password.valueChanges, { initialValue: '' });
  protected readonly strength = computed(() => passwordStrength(this.pw()));
  protected readonly strengthLabel = computed(() => STRENGTH_LABELS[this.strength()]);
  protected readonly hasLength = computed(() => hasMinLength(this.pw()));
  protected readonly hasMix = computed(() => hasLettersAndDigits(this.pw()));

  constructor() {
    super();
    // لو غيّر الباسورد بعد التأكيد، نعيد فحص التطابق
    this.form.controls.password.valueChanges.pipe(takeUntilDestroyed()).subscribe(() =>
      this.form.controls.confirm.updateValueAndValidity({ onlySelf: true }),
    );
  }

  protected submit(): void {
    this.submitted.set(true);
    if (this.form.invalid) return this.form.markAllAsTouched();

    const { name, phone, email, password, confirm } = this.form.getRawValue();
    this.send(
      this.auth.register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: normalizePhone(phone),
        password,
        confirmPassword: confirm,
      }),
    );
  }
}
