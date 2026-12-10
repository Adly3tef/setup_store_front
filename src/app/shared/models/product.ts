import { LocalizedText } from './localized-text';
import { UploadedFile } from './uploaded-file';

/** منتج زي ما الباك بيرجّعه للزوار (GET /products و /home). الأسعار بالقرش: 15000 = 150.00 جنيه. */
export interface Product {
  _id: string;
  name: LocalizedText;
  /** بيتحول لرابط: /product/office-chair */
  slug: string;
  description?: LocalizedText;
  /** الصورة الأولى هي الرئيسية */
  images: UploadedFile[];
  sku?: string;
  category?: { _id: string; name: LocalizedText; slug: string };
  /** القطاعات اللي المنتج مناسب لها (المفعّلة بس) */
  sectors?: { _id: string; name: LocalizedText; slug: string }[];
  /** السعر الأصلي */
  price: number;
  discountPrice?: number;
  stock: number;
  maxQtyPerOrder?: number;
  specifications?: { label: LocalizedText; value: LocalizedText }[];
  dimensions?: { length?: number; width?: number; height?: number; unit?: 'mm' | 'cm' | 'm' };
  materials?: LocalizedText[];
  finishes?: LocalizedText[];
  /** مكونات المنتج (وصف بس، زي محتويات غرفة نوم) */
  components?: LocalizedText[];
  isFeatured?: boolean;
  /** الباك بيحسبها (virtuals): السعر اللي العميل بيدفعه دلوقتي (بعد الخصم لو ساري) */
  effectivePrice?: number;
  hasActiveDiscount?: boolean;
  inStock?: boolean;
}
