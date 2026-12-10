import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { emailRequired } from '../../../shared/validators/form.validators';
import { AuthFormBase } from '../auth-form.base';

/** فورم تسجيل الدخول (/login) بالإيميل وكلمة المرور. القالب: login.html — الستايل: login.css */
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrls: ['../auth-form.css', './login.css'],
  host: { '[class.active]': 'active()', '[attr.inert]': "active() ? null : ''" },
})
export class Login extends AuthFormBase {
  protected readonly mode = 'login' as const;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [emailRequired]],
    password: ['', [Validators.required]],
    remember: [true],
  });

  protected submit(): void {
    this.submitted.set(true);
    if (this.form.invalid) return this.form.markAllAsTouched();

    const { email, password, remember } = this.form.getRawValue();
    this.send(this.auth.login({ email: email.trim().toLowerCase(), password }, remember));
  }
}
