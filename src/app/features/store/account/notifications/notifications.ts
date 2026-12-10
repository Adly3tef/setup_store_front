import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { PageMeta } from '../../../../core/api/api-response';
import { UserNotification, UserNotificationsService } from '../../../../core/notifications/user-notifications.service';

const ICONS: Record<UserNotification['type'], string> = { order: '📦', payment: '💳', fitout: '🛠️', message: '💬' };

/** إشعاراتي: القايمة + تفعيل إشعارات الموبايل. */
@Component({
  selector: 'app-notifications',
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="head">
      <h2>إشعاراتي</h2>
      @if (n.unread() > 0) { <button type="button" class="link" (click)="readAll()">تعليم الكل كمقروء</button> }
    </header>

    <section class="push" aria-label="إشعارات الموبايل">
      @switch (n.pushState()) {
        @case ('on') {
          <p>🔔 إشعارات الموبايل شغّالة على الجهاز ده.</p>
          <button type="button" class="btn ghost" [disabled]="n.busy()" (click)="n.disablePush()">إيقاف</button>
        }
        @case ('off') {
          <p>فعّل الإشعارات عشان توصلك على موبايلك لما طلبك يتأكد أو يتحرك، حتى لو الموقع مقفول.</p>
          <button type="button" class="btn" [disabled]="n.busy()" (click)="n.enablePush()">{{ n.busy() ? '...' : 'فعّل إشعارات الموبايل' }}</button>
        }
        @case ('denied') { <p>الإشعارات متبلّكة من إعدادات المتصفح. افتح إعدادات الموقع واسمح بالإشعارات وبعدين ارجع هنا.</p> }
        @case ('ios-install') { <p>على الآيفون: افتح الموقع من Safari، اضغط زرار المشاركة ثم «إضافة إلى الشاشة الرئيسية»، وافتحه من الأيقونة، وبعدها فعّل الإشعارات من هنا.</p> }
        @case ('unavailable') { <p>إشعارات الموبايل لسه مش متاحة من السيرفر. هتوصلك هنا جوه الموقع.</p> }
        @default { <p>متصفحك مش بيدعم إشعارات الموبايل. الإشعارات هتوصلك هنا جوه الموقع.</p> }
      }
      @if (n.error()) { <p class="err" role="alert">{{ n.error() }}</p> }
    </section>

    @if (state() === 'loading') { <p class="muted">...</p> }
    @else if (state() === 'error') { <p class="err">حصلت مشكلة في تحميل الإشعارات. <button type="button" class="link" (click)="load(page())">حاول تاني</button></p> }
    @else if (!items().length) { <p class="empty">مفيش إشعارات لسه.</p> }
    @else {
      <ul class="list">
        @for (x of items(); track x._id) {
          <li><button type="button" [class.unread]="!x.readAt" (click)="open(x)">
            <span class="ic" aria-hidden="true">{{ icon(x) }}</span>
            <span class="tx"><strong>{{ x.title }}</strong>@if (x.body) { <span>{{ x.body }}</span> }<small>{{ x.createdAt | date: 'd MMM, h:mm a' : '' : 'ar' }}</small></span>
            @if (!x.readAt) { <i class="dot" aria-label="غير مقروء"></i> }
          </button></li>
        }
      </ul>
      @if (meta(); as m) { @if (m.page < m.pages) { <button type="button" class="btn ghost more" [disabled]="loadingMore()" (click)="more()">{{ loadingMore() ? '...' : 'عرض المزيد' }}</button> } }
    }
  `,
  styles: `
    :host { display: grid; gap: 16px; }
    .head { display: flex; align-items: center; justify-content: space-between; gap: 12px; } h2 { margin: 0; font-family: var(--font-display); font-size: 1.4rem; }
    .link { background: none; border: 0; color: var(--green); font-weight: 600; cursor: pointer; padding: 0; }
    .push { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; padding: 14px 16px; background: var(--gold-soft); border: 1px solid var(--line); border-radius: 14px; } .push p { margin: 0; line-height: 1.8; flex: 1 1 260px; }
    .btn { padding: 9px 18px; border-radius: 999px; border: 0; background: var(--green); color: var(--white); font-weight: 700; cursor: pointer; transition: background .2s, transform .15s; } .btn:hover { background: var(--green-dark); } .btn:active { transform: scale(.97); } .btn:disabled { opacity: .6; cursor: default; } .btn.ghost { background: transparent; color: var(--green); border: 1px solid var(--green); }
    .list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
    .list button { width: 100%; display: flex; align-items: center; gap: 12px; text-align: start; padding: 12px 14px; border: 1px solid var(--line); border-radius: 14px; background: var(--white); cursor: pointer; font: inherit; color: inherit; transition: border-color .2s, box-shadow .2s; } .list button:hover { border-color: var(--green); box-shadow: 0 4px 14px rgb(0 0 0 / .06); }
    .list button.unread { background: #f4faf6; border-color: color-mix(in srgb, var(--green) 40%, var(--line)); }
    .ic { font-size: 1.4rem; flex: none; } .tx { display: grid; gap: 2px; min-width: 0; flex: 1; } .tx span { color: var(--muted); font-size: 14px; line-height: 1.7; } .tx small { color: var(--muted); font-size: 12px; }
    .more { justify-self: center; }
    .dot { width: 10px; height: 10px; border-radius: 50%; background: var(--green); flex: none; }
    .empty, .muted { color: var(--muted); text-align: center; padding: 30px 0; } .err { color: #a33; }
  `,
})
export class Notifications {
  protected readonly n = inject(UserNotificationsService);
  private readonly router = inject(Router);
  protected readonly items = signal<UserNotification[]>([]);
  protected readonly meta = signal<PageMeta | null>(null);
  protected readonly page = signal(1);
  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly loadingMore = signal(false);

  constructor() { this.load(1); void this.n.detectPush(); }

  protected icon(x: UserNotification): string { return ICONS[x.type] ?? '🔔'; }
  protected load(p: number): void {
    this.page.set(p); this.state.set('loading');
    this.n.list(p).subscribe({ next: (r) => { this.items.set(r.items); this.meta.set(r.meta); this.state.set('ready'); }, error: () => this.state.set('error') });
  }
  protected more(): void {
    const next = this.page() + 1; this.loadingMore.set(true);
    this.n.list(next).subscribe({ next: (r) => { this.page.set(next); this.items.update((l) => [...l, ...r.items]); this.meta.set(r.meta); this.loadingMore.set(false); }, error: () => this.loadingMore.set(false) });
  }
  protected open(x: UserNotification): void {
    if (!x.readAt) { this.n.markRead(x._id).subscribe(); this.items.update((l) => l.map((i) => (i._id === x._id ? { ...i, readAt: new Date().toISOString() } : i))); }
    void this.router.navigateByUrl(x.url || '/');
  }
  protected readAll(): void { this.n.markAllRead().subscribe(() => this.items.update((l) => l.map((i) => ({ ...i, readAt: i.readAt ?? new Date().toISOString() })))); }
}
