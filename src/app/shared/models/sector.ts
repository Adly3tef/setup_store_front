import { LocalizedText } from './localized-text';
import { UploadedFile } from './uploaded-file';

/** نشاط/قطاع منشأة (عيادات، مطاعم، ...). الباك: GET /sectors و /home (من غير formFields). */
export interface Sector {
  _id: string;
  name: LocalizedText;
  /** بيتحول لرابط: /fitout/clinics */
  slug: string;
  description?: LocalizedText;
  image?: UploadedFile;
  sortOrder: number;
  isActive: boolean;
  /**
   * عدد المنتجات المتاحة في القطاع. الباك لسه مبيرجّعوش (محتاج يتضاف)،
   * فالعدد بيتعرض بس لما يكون موجود.
   */
  productsCount?: number;
}

export type FormFieldType = 'text' | 'textarea' | 'number' | 'select' | 'multiselect' | 'boolean' | 'date';

/** حقل من فورم القطاع (الأدمن هو اللي بيعرّفه). الإجابات بتتبعت في sectorAnswers[key]. */
export interface SectorFormField {
  key: string;
  label: LocalizedText;
  fieldType: FormFieldType;
  isRequired: boolean;
  options?: { value: string; label: LocalizedText }[];
  min?: number;
  max?: number;
  maxLength?: number;
  /** للأرقام: أعداد صحيحة بس */
  isInteger?: boolean;
  sortOrder: number;
}

/** GET /sectors/:slug: القطاع ومعاه حقول الفورم مترتبة */
export interface SectorWithForm extends Sector {
  formFields: SectorFormField[];
}
