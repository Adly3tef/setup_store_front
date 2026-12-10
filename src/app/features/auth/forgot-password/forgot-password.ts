import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { Observable, finalize, interval, take } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { STORE_NAME } from '../../../core/config/store';
import { EMAIL_RE, matchesField } from '../../../shared/validators/form.validators';
import { FORGOT_FIELD_MESSAGES, FORGOT_TEXT, ForgotStep, forgotError } from './forgot-password.messages';

const RESEND_SECONDS = 30;
type FieldKey = keyof typeof FORGOT_FIELD_MESSAGES;

/**
 * /forgot-password: استرجاع كلمة المرور على 3 خطوات في صفحة واحدة (إيميل ← كود ← كلمة جديدة).
 * بعد النجاح المستخدم بيدخل أوتوماتيك لأن الباك بيرجّع توكن.
 */
@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForgotPassword {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly text = FORGOT_TEXT;
  protected readonly storeName = STORE_NAME;
  protected readonly stepIndex = { email: 0, code: 1, password: 2 } as const;

  protected readonly step = signal<ForgotStep>('email');
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly info = signal<string | null>(null);
  protected readonly showPassword = signal(false);
  protected readonly cooldown = signal(0);

  /** الإيميل اللي اتبعت له الكود (الخطوتين التانيين بيستخدموه) */
  private email = '';
  protected readonly sentTo = signal('');

  protected readonly emailForm = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.pattern(EMAIL_RE)]],
  });
  protected readonly codeForm = inject(FormBuilder).nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });
  protected readonly passwordForm = inject(FormBuilder).nonNullable.group({
    newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    confirm: ['', [Validators.required, matchesField('newPassword')]],
  });

  constructor() {
    inject(Title).setTitle(`${FORGOT_TEXT.email.title} | ${STORE_NAME}`);
    this.passwordForm.controls.newPassword.valueChanges.pipe(takeUntilDestroyed()).subscribe(() =>
      this.passwordForm.controls.confirm.updateValueAndValidity({ onlySelf: true }),
    );
  }

  protected bad(c: AbstractControl): boolean { return c.invalid && (c.touched || this.submitted()); }

  protected msg(key: FieldKey, c: AbstractControl): string {
    const m = FORGOT_FIELD_MESSAGES[key] as { required: string; invalid: string };
    return c.errors?.['required'] ? m.required : m.invalid;
  }

  // ===== الخطوات =====

  protected sendEmail(): void {
    if (!this.begin(this.emailForm.invalid, this.emailForm)) return;
    const email = this.emailForm.controls.email.value.trim().toLowerCase();
    this.run(this.auth.requestResetCode(email), 'email', () => {
      this.email = email;
      this.sentTo.set(email);
      this.codeForm.reset();
      this.goTo('code');
      this.startCooldown();
    });
  }

  protected resend(): void {
    if (this.submitting() || this.cooldown() > 0) return;
    this.error.set(null);
    this.info.set(null);
    this.run(this.auth.requestResetCode(this.email), 'email', () => {
      this.info.set(FORGOT_TEXT.code.resent);
      this.startCooldown();
    });
  }

  protected verifyCode(): void {
    if (!this.begin(this.codeForm.invalid, this.codeForm)) return;
    this.run(this.auth.verifyResetCode(this.email, this.codeForm.controls.code.value.trim()), 'code', () => {
      this.passwordForm.reset();
      this.goTo('password');
    });
  }

  protected savePassword(): void {
    if (!this.begin(this.passwordForm.invalid, this.passwordForm)) return;
    this.run(this.auth.resetPassword(this.email, this.passwordForm.controls.newPassword.value), 'password', () => void this.router.navigateByUrl('/'));
  }

  protected changeEmail(): void { this.goTo('email'); }

  /** بيمنع الإرسال المتكرر ويعرض أخطاء الفحص المحلي. بيرجّع true لو نكمّل. */
  private begin(invalid: boolean, form: { markAllAsTouched(): void }): boolean {
    if (this.submitting()) return false;
    this.submitted.set(true);
    this.error.set(null);
    this.info.set(null);
    if (invalid) form.markAllAsTouched();
    return !invalid;
  }

  private run(request$: Observable<unknown>, step: ForgotStep, onSuccess: () => void): void {
    this.submitting.set(true);
    request$.pipe(finalize(() => this.submitting.set(false)), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: onSuccess,
      error: (err: unknown) => {
        const failure = forgotError(step, err);
        this.error.set(failure.message);
        if (failure.restart) this.goTo('email', failure.message);
      },
    });
  }

  private goTo(step: ForgotStep, error: string | null = null): void {
    this.step.set(step);
    this.submitted.set(false);
    this.error.set(error);
    this.info.set(null);
    this.showPassword.set(false);
  }

  private startCooldown(): void {
    this.cooldown.set(RESEND_SECONDS);
    interval(1000).pipe(take(RESEND_SECONDS), takeUntilDestroyed(this.destroyRef)).subscribe(() => this.cooldown.update((s) => Math.max(0, s - 1)));
  }
}
