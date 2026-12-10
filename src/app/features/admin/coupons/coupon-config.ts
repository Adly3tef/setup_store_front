import { CouponStatus } from '../admin.models';

export const COUPON_STATUS_LABELS: Record<CouponStatus, string> = {
  active: 'شغّال',
  inactive: 'متوقف',
  scheduled: 'لسه مبدأش',
  expired: 'منتهي',
  exhausted: 'استُنفد',
};

export const COUPON_STATUS_TONE: Record<CouponStatus, 'good' | 'bad' | 'warn' | ''> = {
  active: 'good', inactive: '', scheduled: 'warn', expired: 'bad', exhausted: 'bad',
};
