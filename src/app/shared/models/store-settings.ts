import { LocalizedText } from './localized-text';
import { UploadedFile } from './uploaded-file';

/** إعدادات الموقع العامة (وثيقة واحدة). الباك: GET /settings. كل الحقول اختيارية لحد ما الأدمن يملأها. */
export interface StoreSettings {
  companyName?: LocalizedText;
  /** الشريط الرفيع فوق الناف بار */
  topBarText?: LocalizedText;
  /** الشريط المتحرك تحت الناف بار: كل سطر رسالة. فاضي = مفيش شريط */
  tickerText?: LocalizedText;
  /** false = الشريط مخفي (والنص محفوظ). غير موجود = ظاهر */
  tickerEnabled?: boolean;
  about?: LocalizedText;
  address?: LocalizedText;
  workingHours?: LocalizedText;
  phone?: string;
  whatsapp?: string;
  email?: string;
  social?: { facebook?: string; instagram?: string; youtube?: string; tiktok?: string };
  logo?: UploadedFile;
  /** بالقرش: 15000 = 150.00 جنيه */
  shippingFee: number;
}
