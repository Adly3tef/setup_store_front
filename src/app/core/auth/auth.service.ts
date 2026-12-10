import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, map, of, switchMap, tap } from 'rxjs';
import { ApiService } from '../api/api.service';
import { parseApiError } from '../api/api-error';
import { ApiResponse } from '../api/api-response';
import { AuthApiResponse, AuthSession, AuthUser, LoginPayload, RegisterPayload } from './auth.models';

const TOKEN_KEY = 'auth.token';
const USER_KEY = 'auth.user';

/** تخزين آمن: لو المتصفح مانع التخزين (وضع خاص مثلاً) بنكمّل من غير ما نكسر الصفحة */
function read(store: Storage | undefined, key: string): string | null {
  try { return store?.getItem(key) ?? null; } catch { return null; }
}
function write(store: Storage | undefined, key: string, value: string | null): void {
  try { value === null ? store?.removeItem(key) : store?.setItem(key, value); } catch { /* تجاهل */ }
}

/**
 * حالة تسجيل الدخول + نداءات الـ auth.
 * - "تذكرني" مفعّل: التوكن في localStorage، غير كده في sessionStorage.
 * - الباك: POST /auth/signup و POST /auth/login بيرجّعوا { success, data: user, token }،
 *   و GET /auth/me بيرجّع بيانات المستخدم الحالي.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  private readonly _token = signal<string | null>(this.load(TOKEN_KEY));
  private readonly _user = signal<AuthUser | null>(this.parseUser(this.load(USER_KEY)));

  readonly token = this._token.asReadonly();
  readonly user = this._user.asReadonly();
  readonly isLoggedIn = computed(() => !!this._token());
  readonly isEmployee = computed(() => this._user()?.role === 'employee');
  readonly isAdmin = computed(() => this._user()?.role === 'admin');
  /** أدمن أو موظف: مش عميل، فمفيش سلة ولا طلبات ولا تجهيز (الباك بيرجّع 403) */
  readonly isStaff = computed(() => this.isAdmin() || this.isEmployee());

  register(payload: RegisterPayload): Observable<AuthSession> {
    return this.api.post<AuthApiResponse>('/auth/signup', payload).pipe(
      map(toSession),
      tap((session) => this.save(session, true)),
    );
  }

  login(payload: LoginPayload, remember: boolean): Observable<AuthSession> {
    return this.api.post<AuthApiResponse>('/auth/login', payload).pipe(
      map(toSession),
      tap((session) => this.save(session, remember)),
    );
  }

  /**
   * PATCH /auth/change-password. الباك بيلغي كل التوكنات القديمة وبيرجّع توكن جديد، فبنستبدله هنا عشان المستخدم يفضل مسجّل دخول.
   */
  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.api.patch<{ success: true; token: string }>('/auth/change-password', { currentPassword, newPassword }).pipe(
      tap((res) => this.saveToken(res.token)),
      map(() => undefined),
    );
  }

  // ===== استرجاع كلمة المرور (إيميل ← كود من 6 أرقام ← كلمة جديدة) =====

  /** POST /auth/forgot-password: بيبعت الكود للإيميل. الرد واحد سواء الإيميل مسجّل أو لا. */
  requestResetCode(email: string): Observable<void> {
    return this.api.post<{ success: true }>('/auth/forgot-password', { email }).pipe(map(() => undefined));
  }

  /** POST /auth/verify-reset-code: بيتأكد من الكود (5 محاولات غلط وبيتلغي). */
  verifyResetCode(email: string, resetCode: string): Observable<void> {
    return this.api.post<{ success: true }>('/auth/verify-reset-code', { email, resetCode }).pipe(map(() => undefined));
  }

  /** POST /auth/reset-password: بيغيّر الباسورد وبيرجّع توكن، فبنسجّل دخول المستخدم ونجيب بياناته (GET /auth/me). */
  resetPassword(email: string, newPassword: string): Observable<AuthUser | null> {
    return this.api.post<{ success: true; token: string }>('/auth/reset-password', { email, newPassword }).pipe(
      tap((res) => {
        write(this.session, TOKEN_KEY, null);
        write(this.session, USER_KEY, null);
        write(this.local, TOKEN_KEY, res.token);
        this._token.set(res.token);
      }),
      switchMap(() => this.refresh()),
    );
  }

  /**
   * بيتأكد إن التوكن المحفوظ لسه صالح وبيحدّث بيانات المستخدم (GET /auth/me).
   * لو التوكن انتهى أو الحساب اتوقف بنمسح الجلسة من غير ما نحوّل المستخدم لأي صفحة.
   * أي خطأ تاني (إنترنت مثلاً) بنتجاهله ونفضل على اللي محفوظ.
   */
  refresh(): Observable<AuthUser | null> {
    return this.api.get<ApiResponse<AuthUser>>('/auth/me').pipe(
      map((res) => res.data),
      tap((user) => this.saveUser(user)),
      catchError((err: unknown) => {
        const status = parseApiError(err)?.status;
        if (status === 401 || status === 403) this.logout(false);
        return of(null);
      }),
    );
  }

  logout(redirect = true): void {
    this._token.set(null);
    this._user.set(null);
    for (const s of [this.local, this.session]) {
      write(s, TOKEN_KEY, null);
      write(s, USER_KEY, null);
    }
    if (redirect) void this.router.navigateByUrl('/login');
  }

  // ===== داخلي =====
  private get local(): Storage | undefined { return typeof localStorage === 'undefined' ? undefined : localStorage; }
  private get session(): Storage | undefined { return typeof sessionStorage === 'undefined' ? undefined : sessionStorage; }

  private load(key: string): string | null {
    return read(this.local, key) ?? read(this.session, key);
  }

  private parseUser(raw: string | null): AuthUser | null {
    try { return raw ? (JSON.parse(raw) as AuthUser) : null; } catch { return null; }
  }

  private save(session: AuthSession, remember: boolean): void {
    const store = remember ? this.local : this.session;
    const other = remember ? this.session : this.local;
    write(other, TOKEN_KEY, null);
    write(other, USER_KEY, null);
    write(store, TOKEN_KEY, session.token);
    write(store, USER_KEY, JSON.stringify(session.user));
    this._token.set(session.token);
    this._user.set(session.user);
  }

  /** تبديل التوكن في نفس المكان المحفوظ فيه (تذكرني ← localStorage، غير كده ← sessionStorage) */
  private saveToken(token: string): void {
    const store = read(this.local, TOKEN_KEY) ? this.local : this.session;
    write(store, TOKEN_KEY, token);
    this._token.set(token);
  }

  /** تحديث بيانات المستخدم في نفس المكان اللي التوكن محفوظ فيه */
  private saveUser(user: AuthUser): void {
    const store = read(this.local, TOKEN_KEY) ? this.local : this.session;
    write(store, USER_KEY, JSON.stringify(user));
    this._user.set(user);
  }
}

function toSession(res: AuthApiResponse): AuthSession {
  return { token: res.token, user: res.data };
}
