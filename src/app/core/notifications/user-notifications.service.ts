import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Observable, firstValueFrom, map, tap } from 'rxjs';
import { ApiService } from '../api/api.service';
import { ApiPagedResponse, ApiResponse, PageMeta } from '../api/api-response';
import { AuthService } from '../auth/auth.service';

export interface UserNotification { _id: string; type: 'order' | 'payment' | 'fitout' | 'message'; title: string; body: string; url: string; readAt?: string; createdAt: string }
export type PushState = 'unsupported' | 'ios-install' | 'denied' | 'unavailable' | 'off' | 'on';

const SW_URL = '/push-sw.js';
const POLL_MS = 60_000;

const keyToBytes = (b64: string): Uint8Array<ArrayBuffer> => {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
};

/** إشعارات العميل: عدّاد الجرس + القايمة + تفعيل إشعارات الموبايل (Web Push). */
@Injectable({ providedIn: 'root' })
export class UserNotificationsService {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly doc = inject(DOCUMENT);

  readonly unread = signal(0);
  readonly pushState = signal<PushState>('off');
  readonly busy = signal(false);
  readonly error = signal('');
  private timer: ReturnType<typeof setInterval> | null = null;
  private readonly isCustomer = computed(() => this.auth.isLoggedIn() && this.auth.user()?.role === 'customer');

  constructor() {
    effect(() => {
      if (this.isCustomer()) { this.start(); } else { this.stop(); }
    });
  }

  private start(): void {
    if (this.timer) return;
    this.refreshCount();
    void this.detectPush();
    this.timer = setInterval(() => { if (!this.doc.hidden) this.refreshCount(); }, POLL_MS);
  }
  private stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null; this.unread.set(0);
  }

  refreshCount(): void {
    this.api.get<ApiResponse<{ unread: number }>>('/me/notifications/unread-count').subscribe({ next: (r) => this.unread.set(r.data.unread), error: () => undefined });
  }

  list(page: number, limit = 15): Observable<{ items: UserNotification[]; meta: PageMeta & { unread?: number } }> {
    return this.api.get<ApiPagedResponse<UserNotification>>('/me/notifications', { page, limit }).pipe(
      tap((r) => this.unread.set((r.meta as { unread?: number }).unread ?? this.unread())),
      map((r) => ({ items: r.data, meta: r.meta as PageMeta & { unread?: number } })),
    );
  }
  markRead(id: string): Observable<unknown> { return this.api.patch(`/me/notifications/${id}/read`, {}).pipe(tap(() => this.unread.update((n) => Math.max(0, n - 1)))); }
  markAllRead(): Observable<unknown> { return this.api.patch('/me/notifications/read-all', {}).pipe(tap(() => this.unread.set(0))); }

  // ---------- Web Push ----------
  private get supported(): boolean {
    const w = this.doc.defaultView;
    return !!w && 'serviceWorker' in w.navigator && 'PushManager' in w && 'Notification' in w;
  }
  private get isIos(): boolean {
    const n = this.doc.defaultView?.navigator; if (!n) return false;
    return /iPhone|iPad|iPod/.test(n.userAgent) || (n.platform === 'MacIntel' && n.maxTouchPoints > 1);
  }
  private get standalone(): boolean {
    const w = this.doc.defaultView; if (!w) return false;
    return w.matchMedia?.('(display-mode: standalone)').matches || (w.navigator as unknown as { standalone?: boolean }).standalone === true;
  }

  async detectPush(): Promise<void> {
    if (!this.supported) { this.pushState.set(this.isIos && !this.standalone ? 'ios-install' : 'unsupported'); return; }
    if (Notification.permission === 'denied') { this.pushState.set('denied'); return; }
    try {
      const reg = await navigator.serviceWorker.getRegistration(SW_URL);
      const sub = await reg?.pushManager.getSubscription();
      this.pushState.set(sub && Notification.permission === 'granted' ? 'on' : 'off');
    } catch { this.pushState.set('off'); }
  }

  /** لازم تتندهي من ضغطة زرار (المتصفح بيشترط كده لطلب الإذن). */
  async enablePush(): Promise<void> {
    this.error.set(''); this.busy.set(true);
    try {
      if (!this.supported) { await this.detectPush(); return; }
      const key = await firstValueFrom(this.api.get<ApiResponse<{ enabled: boolean; publicKey: string | null }>>('/me/notifications/push/key'));
      if (!key.data.enabled || !key.data.publicKey) { this.pushState.set('unavailable'); return; }
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { this.pushState.set(perm === 'denied' ? 'denied' : 'off'); return; }
      const reg = await navigator.serviceWorker.register(SW_URL, { scope: '/' });
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(key.data.publicKey) }));
      await firstValueFrom(this.api.post('/me/notifications/push/subscribe', sub.toJSON()));
      this.pushState.set('on');
    } catch {
      this.error.set('معرفناش نفعّل الإشعارات. جرّب تاني بعد شوية.');
      await this.detectPush();
    } finally { this.busy.set(false); }
  }

  async disablePush(): Promise<void> {
    this.busy.set(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration(SW_URL);
      const sub = await reg?.pushManager.getSubscription();
      if (sub) { await firstValueFrom(this.api.delete('/me/notifications/push/subscribe', { endpoint: sub.endpoint })); await sub.unsubscribe(); }
      this.pushState.set('off');
    } catch { this.error.set('معرفناش نوقّف الإشعارات.'); } finally { this.busy.set(false); }
  }
}
