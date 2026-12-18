import { Injectable, inject } from '@angular/core';
import { EMPTY, catchError } from 'rxjs';
import { ApiService } from '../api/api.service';
import { AuthService } from '../auth/auth.service';

const VISITOR_KEY = 'visitor.id';
const SESSION_KEY = 'visit.counted';

const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;

/**
 * عدّاد الزيارات: بيبعت للباك "زائر دخل" مرة واحدة في كل جلسة متصفح (تاب).
 * - الزائر ليه رقم عشوائي بيتحفظ في المتصفح (مفيش اسم ولا IP)، فنعرف عدد الأشخاص المختلفين وعدد مرات الدخول.
 * - لو الرابط فيه ?src=qr (الباركود المطبوع) الدخول بيتسجّل إنه جه من الباركود.
 * - الأدمن والموظف مش بيتعدّوا، وأي فشل بيتتجاهل (العدّاد مايأثرش على الموقع).
 */
@Injectable({ providedIn: 'root' })
export class VisitTracker {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private done = false;

  track(): void {
    if (this.done || typeof window === 'undefined') return;
    this.done = true;
    if (this.auth.isAdmin() || this.auth.isEmployee()) return;

    try {
      if (sessionStorage.getItem(SESSION_KEY)) return;
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch { /* التخزين مقفول: هنعدّها مرة لكل تحميل صفحة */ }

    const source = new URLSearchParams(window.location.search).get('src') === 'qr' ? 'qr' : 'direct';
    this.api.post('/visits', { visitorId: this.visitorId(), source }).pipe(catchError(() => EMPTY)).subscribe();
  }

  private visitorId(): string {
    try {
      const saved = localStorage.getItem(VISITOR_KEY);
      if (saved && /^[\w-]{8,64}$/.test(saved)) return saved;
      const id = newId();
      localStorage.setItem(VISITOR_KEY, id);
      return id;
    } catch {
      return newId();
    }
  }
}
