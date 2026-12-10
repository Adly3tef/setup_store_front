import { LocalizedText } from './localized-text';
import { UploadedFile } from './uploaded-file';

/** الزرار بيودّي فين: none = مفيش زرار، product/category/sector = slug، fitout = slug قطاع اختياري، url = "/path" أو "https://..." */
export type BannerLinkType = 'none' | 'product' | 'category' | 'sector' | 'fitout' | 'url';

/** بانر الصفحة الرئيسية. الباك: بيجي في GET /home (البانرات الشغّالة بس) */
export interface Banner {
  _id: string;
  title: LocalizedText;
  subtitle?: LocalizedText;
  buttonText?: LocalizedText;
  image?: UploadedFile;
  linkType: BannerLinkType;
  linkValue?: string;
  sortOrder: number;
  isActive: boolean;
  startsAt?: string;
  endsAt?: string;
  /** الباك بيحسبها: مفعّل وليه صورة وفي ميعاده */
  isLive?: boolean;
}
