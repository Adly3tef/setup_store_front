/**
 * مسارات صفحات المتجر في مكان واحد. الناف بار واللافتة وأي كمبوننت بيستخدموها من هنا،
 * فلو غيّرت مسار صفحة تغيّره هنا بس.
 */
export const STORE_PATHS = {
  home: '/',
  store: '/store',
  fitout: '/fitout',
  offers: '/offers',
  featured: '/featured',
  contact: '/contact',
  reviews: '/reviews',
  terms: '/terms',
  privacy: '/privacy',
  cart: '/cart',
  /** محتاج تسجيل دخول (authGuard) */
  checkout: '/checkout',
  login: '/login',
  /** حسابي (محتاج تسجيل دخول) */
  account: '/account',
  accountOrders: '/account/orders',
  /** كود دعوتي وتقدّمي ومكافآتي (عميل بس) */
  accountReferrals: '/account/referrals',
  accountNotifications: '/account/notifications',
  /** طلبات التجهيز: القايمة (/account/fitout) وتفاصيل طلب (/account/fitout/:id) */
  accountFitout: '/account/fitout',
  /** فورم الطلب (مسودة): /fitout/request/:id (محتاج تسجيل دخول) */
  fitoutRequest: '/fitout/request',
  /** بيتبعه id الطلب: /order-success/65f... (محتاج تسجيل دخول) */
  orderSuccess: '/order-success',
  search: '/search',
  /** بيتبعه slug القسم: /category/chairs */
  category: '/category',
  /** بيتبعه slug المنتج: /product/office-chair */
  product: '/product',
} as const;
