export type DiscountType = 'percentage' | 'fixed';

/** شروط البرنامج (GET /referrals/program و جوه /referrals/me). الفلوس بالقرش. */
export interface ReferralProgram {
  enabled: boolean;
  invitee: { discountType: DiscountType; discountValue: number; maxDiscount: number | null; minOrderValue: number };
  reward: { requiredCount: number; discountType: DiscountType; discountValue: number; maxDiscount: number | null; validityDays: number; maxRewardsPerUser: number };
}

export interface ReferralReward {
  code: string;
  discountType: DiscountType;
  discountValue: number;
  maxDiscount: number | null;
  minOrderValue: number;
  expiresAt: string;
  /** active | used | expired | inactive */
  status: 'active' | 'used' | 'expired' | 'inactive';
}

export interface MyInvite { _id: string; inviteeName?: string; status: 'pending' | 'qualified'; createdAt: string; qualifiedAt?: string }

/** رد GET /referrals/me. لو البرنامج متوقف: enabled=false ومفيش code. */
export interface MyReferrals {
  enabled: boolean;
  code: string | null;
  program: ReferralProgram;
  progress?: {
    qualifiedCount: number;
    pendingCount: number;
    rewardsGranted: number;
    maxRewards: number;
    requiredCount: number;
    canEarnMore: boolean;
    /** كام صديق ناقص للمكافأة الجاية (null لو وصلت الحد) */
    toNextReward: number | null;
  };
  rewards?: ReferralReward[];
  invites?: MyInvite[];
}
