/** تقييم المتجر (مش المنتج). */
export interface Review {
  _id: string;
  rating: number;
  comment: string;
  displayName: string;
  createdAt: string;
  editedAt?: string;
}

/** تقييم كما يراه الأدمن (فيه حالة الحذف وبيانات العميل). */
export interface AdminReview extends Review {
  isVisible: boolean;
  user?: { _id: string; name: string; email?: string; phone?: string } | null;
  deletedAt?: string;
  deletedBy?: { _id: string; name: string } | null;
  deleteReason?: string;
}

/** GET /reviews/summary. distribution: عدد التقييمات لكل نجمة. */
export interface ReviewSummary {
  count: number;
  average: number;
  distribution: Record<'1' | '2' | '3' | '4' | '5', number>;
}

/** تقييمي أنا (بدون أي بيانات إدارية). */
export type MyReview = Review & { editedAt?: string };
