import { DestroyRef, Directive, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable, finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { safeReturnUrl } from '../../core/auth/return-url';
import { STORE_NAME } from '../../core/config/store';
import { AuthMode } from './auth-mode';
import { FIELD_MESSAGES, MsgKey, serverErrorMessage, serverFieldErrors } from './auth.messages';

/**
 * الحاجات المشتركة بين فورم الدخول (login/) وفورم التسجيل (register/):
 * حالة الإرسال، إظهار الباسورد، Caps Lock، عرض الأخطاء، ونداء الباك.
 * أي سلوك جديد مشترك بين الفورمين يتحط هنا.
 */
@Directive()
export abstract class AuthFormBase {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /** بيتحدد في كل فورم: 'login' أو 'register' */
  protected abstract readonly mode: AuthMode;
  /** الفورم نفسه (عشان نعرض أخطاء الباك تحت الحقل المناسب) */
  protected abstract readonly form: FormGroup;

  protected readonly storeName = STORE_NAME;

  /** الـ layout بيحدد مين الفورم الظاهر دلوقتي */
  readonly active = input(false);

  protected readonly showPassword = signal(false);
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  protected readonly capsOn = signal(false);
  protected readonly serverError = signal('');

  constructor() {
    // لما الفورم يتخفى (المستخدم راح للصفحة التانية) نرجّع الحالة المؤقتة زي ما كانت
    effect(() => {
      if (this.active()) return;
      this.submitted.set(false);
      this.showPassword.set(false);
      this.serverError.set('');
    });
  }

  protected caps(e: KeyboardEvent): void {
    this.capsOn.set(e.getModifierState?.('CapsLock') ?? false);
  }

  /** الحقل فيه خطأ ومفروض يظهر للمستخدم؟ */
  protected bad(c: AbstractControl): boolean {
    return c.invalid && (c.touched || this.submitted());
  }

  /** نص الخطأ تحت الحقل: خطأ الباك لو موجود، وإلا خطأ الفحص المحلي */
  protected msg(key: MsgKey, c: AbstractControl): string {
    const fromServer = c.errors?.['server'];
    if (typeof fromServer === 'string') return fromServer;
    const m = FIELD_MESSAGES[key];
    return c.errors?.['required'] ? (m.required ?? m.invalid) : m.invalid;
  }

  /** بيبعت الطلب وبيدير حالة الزرار ورسالة الخطأ، وبعد النجاح بيوجّه المستخدم */
  protected send(request$: Observable<unknown>): void {
    if (this.submitting()) return; // منع الضغط المتكرر
    this.serverError.set('');
    this.submitting.set(true);
    request$
      .pipe(finalize(() => this.submitting.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => void this.router.navigateByUrl(this.afterLoginUrl()),
        error: (err: unknown) => this.showServerError(err),
      });
  }

  /** الموظف من غير returnUrl بيروح نقطة البيع، والأدمن للوحة التحكم، وغيره للصفحة الراجع لها */
  private afterLoginUrl(): string {
    const target = this.returnUrl();
    if (target !== '/') return target;
    return this.auth.isEmployee() ? '/pos' : this.auth.isAdmin() ? '/admin' : target;
  }

  /** الصفحة اللي نرجع لها بعد الدخول: returnUrl من الرابط لو آمن، وإلا الرئيسية */
  private returnUrl(): string {
    const params = this.router.parseUrl(this.router.url).queryParams;
    return safeReturnUrl(params['returnUrl']);
  }

  /** أخطاء الحقول تحت الحقل نفسه، وأي خطأ تاني في رسالة عامة فوق الزرار */
  private showServerError(err: unknown): void {
    let shown = 0;
    for (const [name, message] of Object.entries(serverFieldErrors(err, this.mode))) {
      const control = this.form.get(name);
      if (!control) continue;
      control.setErrors({ server: message }); // بتتمسح أوتوماتيك أول ما المستخدم يعدّل الحقل
      control.markAsTouched();
      shown++;
    }
    this.serverError.set(shown ? '' : serverErrorMessage(err, this.mode));
  }
}
