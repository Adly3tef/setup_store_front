import { Banner } from '../../../shared/models/banner';
import { Category } from '../../../shared/models/category';
import { Product } from '../../../shared/models/product';
import { Review, ReviewSummary } from '../../../shared/models/review';
import { Sector } from '../../../shared/models/sector';
import { StoreSettings } from '../../../shared/models/store-settings';

/** رد GET /api/home: كل اللي الصفحة الرئيسية محتاجاه في طلب واحد. */
export interface HomeData {
  settings: StoreSettings;
  /** البانرات الشغّالة بس (مفعّلة، ليها صورة، في ميعادها) مرتبة */
  banners: Banner[];
  categories: Category[];
  sectors: Sector[];
  /** المنتجات المميزة (لسه مفيش قسم بيعرضها في الرئيسية) */
  featured: Product[];
  /** المنتجات اللي عليها خصم ساري دلوقتي (أحدث 8) */
  offers: Product[];
  /** ملخص تقييمات المتجر + أحدث 6 (ممكن يغيب في باك قديم) */
  reviews?: ReviewSummary & { latest: Review[] };
}
