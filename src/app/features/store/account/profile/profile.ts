import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { finalize } from 'rxjs';
import { parseApiError } from '../../../../core/api/api-error';
import { AuthService } from '../../../../core/auth/auth.service';
import { STORE_NAME } from '../../../../core/config/store';
import { formatDate } from '../../../../shared/utils/date';
import { matchesField } from '../../../../shared/validators/form.validators';
import { ACCOUNT_ERRORS, PASSWORD_FIELD_MESSAGES, PROFILE_TEXT } from '../account.messages';

type PasswordField = keyof typeof PASSWORD_FIELD_MESSAGES;

/** بياناتي: بيانات الحساب (للعرض) وتغيير كلمة المرور. الباك مفيهوش تعديل للاسم/الموبايل. */
@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Profile {
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly text = PROFILE_TEXT;
  protected readonly user = this.auth.user;
  protected readonly since = () => formatDate(this.user()?.createdAt);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    confirm: ['', [Validators.required, matchesField('newPassword')]],
  });

  protected readonly showPasswords = signal(false);
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly success = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    inject(Title).setTitle(`${PROFILE_TEXT.title} | ${STORE_NAME}`);
    // لو غيّر الباسورد الجديد بعد التأكيد، نعيد فحص التطابق
    this.form.controls.newPassword.valueChanges.pipe(takeUntilDestroyed()).subscribe(() =>
      this.form.controls.confirm.updateValueAndValidity({ onlySelf: true }),
    );
  }

  protected bad(c: AbstractControl): boolean { return c.invalid && (c.touched || this.submitted()); }

  protected msg(field: PasswordField, c: AbstractControl): string {
    const m = PASSWORD_FIELD_MESSAGES[field] as { required?: string; invalid: string };
    const server = c.errors?.['server'];
    if (typeof server === 'string') return server;
    return c.errors?.['required'] ? (m.required ?? m.invalid) : m.invalid;
  }

  protected submit(): void {
    if (this.submitting()) return;
    this.submitted.set(true);
    this.success.set(false);
    this.error.set(null);
    if (this.form.invalid) return this.form.markAllAsTouched();

    const { currentPassword, newPassword } = this.form.getRawValue();
    if (currentPassword === newPassword) {
      this.setServerError('newPassword', PASSWORD_FIELD_MESSAGES.newPassword.same);
      return;
    }

    this.submitting.set(true);
    this.auth.changePassword(currentPassword, newPassword).pipe(
      finalize(() => this.submitting.set(false)),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: () => {
        this.form.reset();
        this.submitted.set(false);
        this.success.set(true);
      },
      error: (err: unknown) => this.showError(err),
    });
  }

  private showError(err: unknown): void {
    const api = parseApiError(err);
    if (!api || api.status === 0) return this.error.set(ACCOUNT_ERRORS.offline);
    if (api.status === 429) return this.error.set(ACCOUNT_ERRORS.tooMany);
    // الباك بيرد 401 لما كلمة المرور الحالية غلط (والـ interceptor مبيطلّعش المستخدم في نداءات /auth)
    if (api.status === 401) return this.setServerError('currentPassword', PASSWORD_FIELD_MESSAGES.currentPassword.wrong);

    if (api.status === 400) {
      let shown = 0;
      for (const e of api.fieldErrors) {
        if (e.field === 'currentPassword') this.setServerError('currentPassword', PASSWORD_FIELD_MESSAGES.currentPassword.required), shown++;
        if (e.field === 'newPassword') {
          this.setServerError('newPassword', /different/i.test(e.message) ? PASSWORD_FIELD_MESSAGES.newPassword.same : PASSWORD_FIELD_MESSAGES.newPassword.invalid);
          shown++;
        }
      }
      if (shown) return;
    }
    this.error.set(ACCOUNT_ERRORS.unknown);
  }

  private setServerError(field: 'currentPassword' | 'newPassword', message: string): void {
    const control = this.form.controls[field];
    control.setErrors({ server: message }); // بتتمسح أول ما العميل يعدّل الحقل
    control.markAsTouched();
  }
}
