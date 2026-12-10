import { Banner } from '../../../../shared/models/banner';
import { STORE_PATHS } from '../../store-paths';

/** وجهة زرار البانر: صفحة جوه الموقع (routerLink) أو رابط خارجي (href) */
export type BannerLink =
  | { kind: 'internal'; commands: string[]; queryParams?: Record<string, string> }
  | { kind: 'external'; href: string };

/**
 * بيحوّل linkType و linkValue بتوع الباك لوجهة. بيرجّع null لو مفيش زرار أو الرابط مش آمن.
 * الباك بيقبل في url بس "/path" أو "https://..." وإحنا بنتأكد كمان من ناحيتنا.
 */
export function bannerLink(banner: Pick<Banner, 'linkType' | 'linkValue'>): BannerLink | null {
  const value = (banner.linkValue ?? '').trim();

  switch (banner.linkType) {
    case 'product':
      return value ? { kind: 'internal', commands: [STORE_PATHS.product, value] } : null;
    case 'category':
      return value ? { kind: 'internal', commands: [STORE_PATHS.category, value] } : null;
    case 'sector':
      return value ? { kind: 'internal', commands: [STORE_PATHS.fitout, value] } : null;
    case 'fitout':
      return value
        ? { kind: 'internal', commands: [STORE_PATHS.fitout], queryParams: { sector: value } }
        : { kind: 'internal', commands: [STORE_PATHS.fitout] };
    case 'url':
      return urlLink(value);
    default:
      return null; // 'none'
  }
}

function urlLink(value: string): BannerLink | null {
  if (/^https:\/\/\S+$/.test(value)) return { kind: 'external', href: value };
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return null;

  const [path, query = ''] = value.split('#')[0].split('?');
  const queryParams = Object.fromEntries(new URLSearchParams(query));
  return { kind: 'internal', commands: [path], ...(query && { queryParams }) };
}
