import { Banner } from '../../../../shared/models/banner';
import { localized } from '../../../../shared/utils/localized';
import { BannerLink, bannerLink } from './banner-link';
import { HERO_DEFAULT_BUTTON } from './hero.config';

/** اللي اللافتة بتعرضه فعلاً (جاهز للقالب). بنحوّل بانر الباك لشكل ده في مكان واحد. */
export interface HeroSlide {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  /** الزرار الأساسي. null لو البانر مفيهوش رابط */
  cta: { label: string; link: BannerLink } | null;
}

/** البانرات اللي ليها صورة بس هي اللي بتتعرض */
export function toHeroSlides(banners: readonly Banner[]): HeroSlide[] {
  return banners.flatMap((b) => {
    const imageUrl = b.image?.url;
    if (!imageUrl) return [];

    const link = bannerLink(b);
    return [{
      id: b._id,
      title: localized(b.title),
      subtitle: localized(b.subtitle),
      imageUrl,
      cta: link ? { label: localized(b.buttonText, HERO_DEFAULT_BUTTON), link } : null,
    }];
  });
}
