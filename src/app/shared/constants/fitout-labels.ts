import { AttachmentKind } from '../models/fitout';

/** أسماء عربية مشتركة بين المتجر ولوحة التحكم */

export const ATTACHMENT_KIND_LABELS: Record<AttachmentKind, string> = {
  space_photo: 'صور المكان', floor_plan: 'مخطط الأرضية', drawing: 'رسم تنفيذي', reference: 'صور مرجعية', other: 'أخرى',
};
