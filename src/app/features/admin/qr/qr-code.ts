import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { toDataURL, toString as toSvg } from 'qrcode';
import { ADMIN_PATHS } from '../admin-paths';
import { PageHeader } from '../shared/page-header';
import { ToastService } from '../shared/toast.service';

const escapeHtml = (v: string) => v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

/**
 * باركود المنصة: الأدمن بيطلّع باركود لرابط الموقع، ينزّله (PNG/SVG) أو يطبعه كبوستر جاهز ويوزّعه.
 * الباركود بيحط ?src=qr في الرابط، فكل دخول منه بيتعدّ في الرئيسية (كارت "دخلوا من الباركود").
 */
@Component({
  selector: 'adm-qr-code',
  imports: [FormsModule, RouterLink, PageHeader],
  templateUrl: './qr-code.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QrCode {
  private readonly toast = inject(ToastService);
  protected readonly paths = ADMIN_PATHS;

  protected readonly siteUrl = signal(typeof window === 'undefined' ? '' : window.location.origin);
  protected readonly trackScans = signal(true);
  protected readonly headline = signal('امسح الباركود وتسوّق من المنصة');
  protected readonly subline = signal('أسعار مميزة · توصيل لحد باب البيت');

  /** الرابط اللي هيتحط في الباركود (أو null لو الرابط مش صالح) */
  protected readonly link = computed(() => {
    const raw = this.siteUrl().trim();
    if (!/^https?:\/\/\S+$/i.test(raw)) return null;
    try {
      const url = new URL(raw);
      if (this.trackScans()) url.searchParams.set('src', 'qr');
      return url.toString();
    } catch {
      return null;
    }
  });

  protected readonly dataUrl = signal<string | null>(null);
  protected readonly failed = signal(false);

  constructor() {
    effect(() => { void this.render(this.link()); });
  }

  private async render(link: string | null): Promise<void> {
    if (!link) { this.dataUrl.set(null); this.failed.set(false); return; }
    try {
      const url = await toDataURL(link, { width: 1024, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#ffffff' } });
      if (link === this.link()) { this.dataUrl.set(url); this.failed.set(false); }
    } catch {
      if (link === this.link()) { this.dataUrl.set(null); this.failed.set(true); }
    }
  }

  protected downloadPng(): void {
    const url = this.dataUrl();
    if (url) this.save(url, 'qr-code.png');
  }

  protected async downloadSvg(): Promise<void> {
    const link = this.link();
    if (!link) return;
    try {
      const svg = await toSvg(link, { type: 'svg', margin: 2, errorCorrectionLevel: 'M' });
      const blobUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      this.save(blobUrl, 'qr-code.svg');
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
    } catch {
      this.toast.error('معرفناش نطلّع ملف SVG');
    }
  }

  /** بوستر جاهز للطباعة (A4): العنوان + الباركود + الرابط. بيتفتح في نافذة جديدة ويطبع. */
  protected print(): void {
    const img = this.dataUrl();
    if (!img) return;
    const w = window.open('', '_blank', 'width=820,height=1100');
    if (!w) { this.toast.error('المتصفح منع النافذة. اسمح بالنوافذ المنبثقة وجرّب تاني'); return; }
    const shown = escapeHtml(this.siteUrl().trim().replace(/^https?:\/\//i, '').replace(/\/$/, ''));
    w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>باركود المنصة</title>
<style>
@page { size: A4; margin: 14mm; }
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: Tahoma, Arial, sans-serif; color: #111; text-align: center; }
.poster { width: 100%; max-width: 640px; padding: 28px; border: 4px solid #111; border-radius: 28px; }
h1 { margin: 0 0 8px; font-size: 40px; line-height: 1.35; }
p { margin: 0; font-size: 22px; color: #333; }
img { display: block; width: 100%; max-width: 480px; margin: 24px auto; }
.url { direction: ltr; font-size: 22px; font-weight: 700; letter-spacing: .3px; }
</style></head><body>
<div class="poster"><h1>${escapeHtml(this.headline().trim())}</h1><p>${escapeHtml(this.subline().trim())}</p><img src="${img}" alt="QR"><div class="url">${shown}</div></div>
</body></html>`);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 400);
  }

  private save(href: string, name: string): void {
    const a = document.createElement('a');
    a.href = href;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
}
