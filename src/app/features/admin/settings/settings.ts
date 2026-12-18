import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminSettingsService } from '../admin-settings.service';
import { AdminSettings } from '../admin.models';
import { ActionRunner, apiMessage } from '../shared/action-runner';
import { IMAGE_ACCEPT, checkImage } from '../shared/image-file';
import { ConfirmDialog } from '../shared/confirm-dialog';
import { PageHeader } from '../shared/page-header';
import { StateBox } from '../shared/state-box';

const phoneRule = Validators.pattern(/^([0-9+\-\s()]{7,20})?$/);
const https = Validators.pattern(/^(https:\/\/\S+)?$/);
const piasters = (egp: number | string | null) => Math.round(Number(egp) * 100);

/** إعدادات الموقع: بيانات الشركة والتواصل والسوشيال والشحن واللوجو. */
@Component({
  selector: 'adm-settings',
  imports: [ReactiveFormsModule, PageHeader, StateBox, ConfirmDialog],
  templateUrl: './settings.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Settings {
  private readonly service = inject(AdminSettingsService);
  private readonly nn = inject(FormBuilder).nonNullable;
  protected readonly act = new ActionRunner();
  protected readonly accept = IMAGE_ACCEPT;

  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly loadError = signal('');
  protected readonly settings = signal<AdminSettings | null>(null);
  protected readonly imageError = signal<string | null>(null);
  protected readonly deletingTicker = signal(false);

  protected readonly form = this.nn.group({
    companyAr: ['', Validators.maxLength(100)], companyEn: ['', Validators.maxLength(100)],
    topBarAr: ['', Validators.maxLength(200)], topBarEn: ['', Validators.maxLength(200)],
    tickerOn: [true], tickerAr: ['', Validators.maxLength(500)], tickerEn: ['', Validators.maxLength(500)],
    aboutAr: ['', Validators.maxLength(2000)], aboutEn: ['', Validators.maxLength(2000)],
    addressAr: ['', Validators.maxLength(300)], addressEn: ['', Validators.maxLength(300)],
    hoursAr: ['', Validators.maxLength(200)], hoursEn: ['', Validators.maxLength(200)],
    phone: ['', phoneRule], whatsapp: ['', phoneRule],
    email: ['', [Validators.email, Validators.maxLength(120)]],
    facebook: ['', https], instagram: ['', https], youtube: ['', https], tiktok: ['', https],
    shippingFee: this.nn.control<number | null>(0, [Validators.required, Validators.min(0)]),
  });

  constructor() { this.load(); }

  protected load(): void {
    this.state.set('loading');
    this.service.get().subscribe({
      next: (s) => { this.fill(s); this.state.set('ready'); },
      error: (e: unknown) => { this.loadError.set(apiMessage(e, 'تعذّر تحميل الإعدادات.')); this.state.set('error'); },
    });
  }

  private fill(s: AdminSettings): void {
    this.settings.set(s);
    this.form.reset({
      companyAr: s.companyName?.ar ?? '', companyEn: s.companyName?.en ?? '',
      topBarAr: s.topBarText?.ar ?? '', topBarEn: s.topBarText?.en ?? '',
      tickerOn: s.tickerEnabled !== false, tickerAr: s.tickerText?.ar ?? '', tickerEn: s.tickerText?.en ?? '',
      aboutAr: s.about?.ar ?? '', aboutEn: s.about?.en ?? '',
      addressAr: s.address?.ar ?? '', addressEn: s.address?.en ?? '',
      hoursAr: s.workingHours?.ar ?? '', hoursEn: s.workingHours?.en ?? '',
      phone: s.phone ?? '', whatsapp: s.whatsapp ?? '', email: s.email ?? '',
      facebook: s.social?.facebook ?? '', instagram: s.social?.instagram ?? '',
      youtube: s.social?.youtube ?? '', tiktok: s.social?.tiktok ?? '',
      shippingFee: (s.shippingFee ?? 0) / 100,
    });
  }

  private text(ar: string, en: string) {
    const a = ar.trim();
    return a ? { ar: a, ...(en.trim() && { en: en.trim() }) } : null; // null = مسح الحقل (الباك بيقبلها)
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.act.error.set('في حقول محتاجة تصحيح (متعلّمة بالأحمر).');
      return;
    }
    const v = this.form.getRawValue();
    // social بتتبدّل كاملة في الباك، فبنبعت اللي فيه قيمة بس
    const social = Object.fromEntries(
      (['facebook', 'instagram', 'youtube', 'tiktok'] as const).filter((k) => v[k].trim()).map((k) => [k, v[k].trim()]),
    );
    const payload: Record<string, unknown> = {
      companyName: this.text(v.companyAr, v.companyEn),
      topBarText: this.text(v.topBarAr, v.topBarEn),
      tickerText: this.text(v.tickerAr, v.tickerEn),
      tickerEnabled: v.tickerOn,
      about: this.text(v.aboutAr, v.aboutEn),
      address: this.text(v.addressAr, v.addressEn),
      workingHours: this.text(v.hoursAr, v.hoursEn),
      phone: v.phone.trim() || null,
      whatsapp: v.whatsapp.trim() || null,
      email: v.email.trim() || null,
      social,
      shippingFee: piasters(v.shippingFee),
    };
    this.act.run('save', this.service.update(payload), { ok: 'تم حفظ الإعدادات', toastError: false, done: (s) => this.fill(s) });
  }

  /** حذف الشريط نهائياً (النص بيتمسح). بيتحفظ فوراً من غير ما يلمس باقي الإعدادات. */
  protected deleteTicker(): void {
    this.act.run('ticker', this.service.update({ tickerText: null }), {
      ok: 'تم حذف الشريط',
      toastError: false,
      done: (s) => {
        this.deletingTicker.set(false);
        this.form.patchValue({ tickerAr: s.tickerText?.ar ?? '', tickerEn: s.tickerText?.en ?? '' });
        this.settings.update((c) => ({ ...c!, tickerText: s.tickerText }));
      },
    });
  }

  protected onLogo(e: Event): void {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const problem = checkImage(file);
    this.imageError.set(problem);
    if (problem) return;
    this.act.run('logo', this.service.setLogo(file), { ok: 'تم رفع اللوجو', done: (s) => this.settings.update((c) => ({ ...c!, logo: s.logo })) });
  }

  protected removeLogo(): void {
    this.act.run('logo', this.service.removeLogo(), { ok: 'تم حذف اللوجو', done: (s) => this.settings.update((c) => ({ ...c!, logo: s.logo })) });
  }

  protected invalid(name: string): boolean {
    const c = this.form.get(name);
    return !!c && c.touched && c.invalid;
  }
}
