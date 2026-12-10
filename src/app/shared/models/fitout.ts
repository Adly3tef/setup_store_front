import { LocalizedText } from './localized-text';
import { SectorFormField } from './sector';

/** حالات طلب تجهيز المنشأة (الباك: CustomFitOutRequest.status) */
export type FitoutStatus =
  | 'draft' | 'pending_review' | 'under_review' | 'quotation_sent' | 'confirmed'
  | 'in_production' | 'ready' | 'completed' | 'rejected' | 'cancelled';

export type AttachmentKind = 'space_photo' | 'floor_plan' | 'drawing' | 'reference' | 'other';

export interface FitoutAttachment {
  _id: string;
  key: string;
  url: string;
  mimeType?: string;
  /** image أو raw (PDF/DWG/DXF) */
  resourceType: 'image' | 'raw';
  size?: number;
  originalName?: string;
  kind: AttachmentKind;
}

/** قيمة الإجابة: نص أو رقم أو true/false أو قايمة (multiselect) */
export type SectorAnswer = string | number | boolean | string[];

/** طلب كامل زي ما العميل بيشوفه (GET /fitout-requests/:id). الفلوس بالقرش. */
export interface FitoutRequest {
  _id: string;
  referenceNumber?: string;
  status: FitoutStatus;
  sector: string;
  sectorSnapshot?: { name: LocalizedText; slug: string };
  statusHistory?: { status: FitoutStatus; at: string; note?: string }[];
  location?: { governorate?: string; city?: string; address?: string };
  expectedBudget?: number;
  notes?: string;
  contact?: { name?: string; phone?: string; email?: string };
  sectorAnswers?: Record<string, SectorAnswer>;
  /** نسخة حقول الفورم وقت الإرسال (عشان نعرض الإجابات بأسمائها) */
  formSnapshot?: SectorFormField[];
  attachments?: FitoutAttachment[];
  submittedAt?: string;
  rejectReason?: string;
  cancelledAt?: string;
  cancelledBy?: 'customer' | 'admin';
  cancelReason?: string;
  agreedPrice?: number;
  estimatedDurationDays?: number;
  confirmedAt?: string;
  completedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

/** صف في قايمة طلباتي (GET /fitout-requests) */
export type FitoutListItem = Pick<
  FitoutRequest,
  '_id' | 'referenceNumber' | 'status' | 'sector' | 'sectorSnapshot' | 'location' | 'expectedBudget' | 'submittedAt' | 'createdAt' | 'updatedAt'
>;

export type QuotationStatus = 'sent' | 'accepted' | 'rejected' | 'superseded' | 'withdrawn' | 'expired';

/** عرض سعر على طلبي (للقراءة بس). effectiveStatus بيحسب "منتهي" لو عدّى تاريخ الصلاحية. */
export interface QuotationImage { _id: string; url: string; originalName?: string }

export interface Quotation {
  _id: string;
  version: number;
  status: string;
  effectiveStatus: QuotationStatus;
  price: number;
  scopeOfWork: string;
  estimatedDurationDays: number;
  validityDays?: number;
  validUntil?: string;
  customerNotes?: string;
  images?: QuotationImage[];
  customerApprovedAt?: string;
  sentAt?: string;
  rejectReason?: string;
  withdrawReason?: string;
}
