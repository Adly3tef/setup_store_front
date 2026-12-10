import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { catchError, of } from 'rxjs';
import { STORE_NAME } from '../../../core/config/store';
import { localized } from '../../../shared/utils/localized';
import { CatalogService } from '../catalog.service';
import { CONTACT_TEXT, SOCIAL_LABELS, safeUrl, whatsappUrl } from './contact.config';

/** /contact: بيانات التواصل كلها من إعدادات الموقع (GET /settings). أي حقل فاضي بيتخفى. الباك مفيهوش فورم رسائل. */
@Component({
  selector: 'app-contact',
  templateUrl: './contact.html',
  styleUrl: './contact.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Contact {
  private readonly settings = toSignal(inject(CatalogService).settings().pipe(catchError(() => of(null))), { initialValue: null });

  protected readonly text = CONTACT_TEXT;
  protected readonly phone = computed(() => this.settings()?.phone?.trim() || null);
  protected readonly whatsapp = computed(() => whatsappUrl(this.settings()?.whatsapp));
  protected readonly whatsappNumber = computed(() => this.settings()?.whatsapp?.trim() || null);
  protected readonly email = computed(() => this.settings()?.email?.trim() || null);
  protected readonly address = computed(() => localized(this.settings()?.address) || null);
  protected readonly hours = computed(() => localized(this.settings()?.workingHours) || null);
  protected readonly socials = computed(() => {
    const s = this.settings()?.social ?? {};
    return (Object.keys(SOCIAL_LABELS) as (keyof typeof SOCIAL_LABELS)[]).flatMap((key) => {
      const url = safeUrl(s[key]);
      return url ? [{ key, label: SOCIAL_LABELS[key] as string, url }] : [];
    });
  });
  protected readonly hasAny = computed(() => !!(this.phone() || this.whatsapp() || this.email() || this.address() || this.hours() || this.socials().length));

  constructor() {
    inject(Title).setTitle(`${CONTACT_TEXT.title} | ${STORE_NAME}`);
  }
}
