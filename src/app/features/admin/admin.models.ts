import { PageMeta } from '../../core/api/api-response';
import { SectorFormField } from '../../shared/models/sector';
import { Banner } from '../../shared/models/banner';
import { StoreSettings } from '../../shared/models/store-settings';
import { Product } from '../../shared/models/product';
import { UploadedFile } from '../../shared/models/uploaded-file';
import { Order, OrderStatus } from '../../shared/models/order';
import { LocalizedText } from '../../shared/models/localized-text';
import { FitoutRequest, FitoutStatus, QuotationImage, QuotationStatus } from '../../shared/models/fitout';

/** رد القوايم المقسّمة */
export interface Page<T> {
  items: T[];
  meta: PageMeta;
}

export interface PersonRef { _id: string; name: string; phone?: string; email?: string; role?: string }

// ---------- الطلبات ----------
export interface OrderHistoryEntry { status: OrderStatus; at: string; by?: PersonRef | string; note?: string }

export interface AdminOrder extends Omit<Order, 'cancelledBy'> {
  user?: PersonRef;
  statusHistory?: OrderHistoryEntry[];
  paidAmount?: number;
  collectedBy?: PersonRef;
  cancelledBy?: 'customer' | 'admin';
}

// ---------- طلبات التجهيز ----------
export type ContactOutcome = 'reached' | 'no_answer' | 'call_back_later' | 'other';

export interface ContactLogEntry { _id: string; at: string; by?: PersonRef; note: string; outcome?: ContactOutcome }

export interface FitoutPayment { _id?: string; amount: number; receivedAt: string; note?: string; by?: PersonRef }

export interface AdminFitoutListItem {
  _id: string;
  referenceNumber?: string;
  status: FitoutStatus;
  sectorSnapshot?: { name: LocalizedText; slug: string };
  location?: { governorate?: string; city?: string };
  /** بالقرش */
  expectedBudget?: number;
  notes?: string;
  contact?: { name?: string; phone?: string };
  submittedAt?: string;
  attachmentsCount: number;
  customerApprovedAt?: string;
}

export interface AdminFitoutRequest extends Omit<FitoutRequest, 'statusHistory'> {
  user?: PersonRef;
  statusHistory?: { status: FitoutStatus; at: string; note?: string; by?: PersonRef | string }[];
  contactLog?: ContactLogEntry[];
  payments?: FitoutPayment[];
  agreedQuotation?: string;
  customerApprovedAt?: string;
}

export interface AdminQuotation {
  _id: string;
  version: number;
  /** draft | sent | accepted | rejected | superseded | withdrawn */
  status: string;
  effectiveStatus?: QuotationStatus | 'draft';
  price: number;
  scopeOfWork: string;
  estimatedDurationDays: number;
  validityDays?: number;
  validUntil?: string;
  customerNotes?: string;
  internalNote?: string;
  images?: QuotationImage[];
  customerApprovedAt?: string;
  sentAt?: string;
  rejectReason?: string;
  withdrawReason?: string;
  createdBy?: PersonRef;
  decidedBy?: PersonRef;
}

export interface QuotationPayload {
  price: number;
  scopeOfWork: string;
  estimatedDurationDays: number;
  validityDays?: number;
  customerNotes?: string;
  internalNote?: string;
}

// ---------- لوحة المؤشرات ----------
export interface DashboardDay {
  day: string;
  orders: number;
  ordersCancelled: number;
  ordersValue: number;
  collected: number;
  newCustomers: number;
  fitoutSubmitted: number;
  fitoutConfirmed: number;
  fitoutConfirmedValue: number;
  /** زوّار مختلفين في اليوم */
  visitors: number;
  /** مرات الدخول في اليوم */
  visits: number;
  /** مرات الدخول من الباركود */
  qrVisits: number;
}

export interface DashboardProduct { _id: string; name: LocalizedText; slug: string; sku?: string; stock: number; salesCount?: number }

export interface Dashboard {
  period: { days: number; from: string; to: string };
  orders: {
    byStatus: Record<OrderStatus, number>;
    needsAction: number;
    cashToCollect: { count: number; amount: number };
    inPeriod: { count: number; cancelled: number; value: number; collected: number };
  };
  fitout: {
    byStatus: Record<Exclude<FitoutStatus, 'draft'>, number>;
    needsAction: number;
    inPeriod: { submitted: number; confirmed: number; confirmedValue: number };
  };
  products: {
    active: number; outOfStock: number; lowStock: number; lowStockThreshold: number;
    lowStockItems: DashboardProduct[]; topSelling: DashboardProduct[];
  };
  customers: { total: number; newInPeriod: number };
  visits: {
    today: { visitors: number; visits: number };
    /** visitors = أشخاص مختلفين (اللي دخل 3 أيام يتعدّ مرة)، visits = كل مرة دخل فيها */
    inPeriod: { visitors: number; visits: number; qrVisits: number; qrVisitors: number };
  };
  daily: DashboardDay[];
}

// ---------- الكتالوج ----------
export interface AdminCategory {
  _id: string;
  name: LocalizedText;
  slug: string;
  description?: LocalizedText;
  image?: UploadedFile;
  sortOrder: number;
  isActive: boolean;
  showInNavbar: boolean;
}

export interface AdminSectorRef { _id: string; name: LocalizedText; slug: string; isActive?: boolean }

export interface AdminProduct extends Omit<Product, 'category' | 'sectors' | 'images'> {
  images: (UploadedFile & { _id: string })[];
  category?: { _id: string; name: LocalizedText; slug: string; isActive?: boolean } | string;
  sectors?: (AdminSectorRef | string)[];
  status: 'active' | 'inactive';
  discountStartsAt?: string | null;
  discountEndsAt?: string | null;
  deletedAt?: string | null;
  salesCount?: number;
  /** حد التنبيه للمنتج ده (0-1000)؛ لو فاضي بيستخدم الحد العام */
  lowStockThreshold?: number | null;
  createdAt?: string;
}

// ---------- القطاعات ----------
export interface AdminSector {
  _id: string;
  name: LocalizedText;
  slug: string;
  description?: LocalizedText;
  image?: UploadedFile;
  sortOrder: number;
  isActive: boolean;
  /** بتيجي بس من GET /sectors/admin/:id (مش من القايمة) */
  formFields?: SectorFormField[];
}

// ---------- البانرات ----------
export type AdminBanner = Banner;

// ---------- الكوبونات ----------
export type CouponStatus = 'inactive' | 'scheduled' | 'expired' | 'exhausted' | 'active';

export interface AdminCoupon {
  _id: string;
  code: string;
  description?: string;
  discountType: 'percentage' | 'fixed';
  /** نسبة (1-100) لو percentage، أو قرش لو fixed */
  discountValue: number;
  maxDiscount?: number | null;
  minOrderValue: number;
  startsAt?: string | null;
  expiresAt?: string | null;
  maxUses?: number | null;
  maxUsesPerUser: number;
  usedCount: number;
  isActive: boolean;
  status: CouponStatus;
  remainingUses: number | null;
  /** admin = كوبون عادي، referral_reward = مكافأة إحالة بتتولّد تلقائي */
  source?: 'admin' | 'referral_reward';
  ownerUser?: PersonRef | string | null;
  createdAt?: string;
}

// ---------- العملاء ----------
export type UserRole = 'customer' | 'employee' | 'admin';

export interface AdminCustomer {
  _id: string;
  name: string;
  role?: UserRole;
  phone?: string;
  email?: string;
  isActive: boolean;
  createdAt?: string;
  lastLoginAt?: string;
}

export interface AdminCustomerDetails {
  user: AdminCustomer;
  stats: { orders: number; deliveredOrders: number; cancelledOrders: number; totalPaid: number; fitoutRequests: number };
}

// ---------- الإعدادات وسجل العمليات ----------
export type AdminSettings = StoreSettings;

export interface AuditEntry {
  _id: string;
  actor: string;
  actorName?: string;
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  route: string;
  module?: string;
  entityId?: string;
  statusCode?: number;
  actorRole?: 'admin' | 'employee';
  changedFields?: string[];
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  values?: Record<string, unknown>;
  ip?: string;
  at: string;
}

// ---------- الإشعارات والمخزون المنخفض ----------
export interface AdminNotification {
  _id: string;
  type: 'low_stock' | 'out_of_stock';
  productId: string | null;
  productSlug: string | null;
  productName: LocalizedText;
  sku?: string;
  image?: string;
  stockAtAlert: number;
  /** المخزون دلوقتي (مش وقت التنبيه) */
  currentStock: number | null;
  threshold: number;
  open: boolean;
  read: boolean;
  resolvedAt?: string;
  createdAt: string;
}

export interface LowStockProduct {
  _id: string;
  name: LocalizedText;
  slug: string;
  sku?: string;
  stock: number;
  lowStockThreshold: number;
  image: string | null;
}

// ---------- الموظفين والتقارير ----------
export interface AdminEmployee {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
  isActive: boolean;
  employeeSince?: string;
  lastLoginAt?: string;
  stats: { sales: number; pieces: number; amount: number; lastSaleAt: string | null };
}

export interface SalesReport {
  period: { days: number; from: string; to: string };
  employees: { total: number; active: number; inactive: number };
  allTime: { sales: number; pieces: number; amount: number };
  inPeriod: { sales: number; pieces: number; amount: number };
  byEmployee: { employeeId: string; name: string; role: string; isActive: boolean; sales: number; pieces: number; amount: number; lastSaleAt: string | null }[];
  daily: { day: string; sales: number; pieces: number; amount: number }[];
  inventory: { activeProducts: number; totalPieces: number; outOfStock: number; lowStock: number };
  notifications: { unread: number };
}

export type TopChannel = 'all' | 'employees' | 'online';

export interface TopProduct {
  productId: string;
  name: LocalizedText;
  sku?: string;
  slug: string | null;
  image: string | null;
  currentStock: number | null;
  pieces: number;
  employees: { pieces: number; amount: number };
  online: { pieces: number; amount: number };
}

// ---------- الشات بوت والنمو (إحالات + عودة) ----------
export interface UnansweredQuestion {
  _id: string;
  text: string;
  intent?: 'unknown' | 'no_product';
  language?: 'ar' | 'en';
  count: number;
  lastAskedAt: string;
}

export type DiscountKind = 'percentage' | 'fixed';

/** كل الفلوس بالقرش؛ النسبة 1-100 لو percentage. */
export interface ReferralSettings {
  enabled: boolean;
  inviteeDiscountType: DiscountKind;
  inviteeDiscountValue: number;
  inviteeMaxDiscount: number;
  minOrderValue: number;
  requiredCount: number;
  rewardDiscountType: DiscountKind;
  rewardDiscountValue: number;
  rewardMaxDiscount: number;
  rewardValidityDays: number;
  maxRewardsPerUser: number;
}

export interface ComebackSettings {
  enabled: boolean;
  discountType: DiscountKind;
  discountValue: number;
  maxDiscount: number;
  minOrderValue: number;
  windowDays: number;
}

export type ReferralStatus = 'pending' | 'qualified' | 'cancelled' | 'rejected';

export interface AdminReferral {
  _id: string;
  status: ReferralStatus;
  referrer?: PersonRef & { isActive?: boolean };
  invitee?: PersonRef;
  inviteeName?: string;
  codeUsed: string;
  deliveryPhone: string;
  order?: { _id: string; orderNumber: string; total: number; status: string; paymentStatus: string };
  discountAmount: number;
  qualifiedAt?: string;
  rejectedAt?: string;
  rejectReason?: string;
  revokedRewards?: string[];
  createdAt: string;
}

export interface ReferralSummary {
  referral: {
    enabled: boolean;
    invitations: Record<ReferralStatus | 'total', number>;
    discountGiven: { orders: number; amount: number };
    rewards: { granted: number; active: number; used: number; expired: number; deactivated: number };
    topReferrers: { userId: string | null; name: string | null; email: string | null; code: string; qualifiedCount: number; rewardsGranted: number }[];
  };
  comeback: { enabled: boolean; uses: number; discountGiven: number };
}

export interface ComebackUseRow {
  _id: string;
  user?: PersonRef;
  order?: { _id: string; orderNumber: string; total: number; status: string };
  sourceOrder?: { _id: string; orderNumber: string; deliveredAt?: string };
  discountAmount: number;
  active: boolean;
  createdAt: string;
}
