import { LocalizedText } from './localized-text';
import { UploadedFile } from './uploaded-file';

/** قسم في المتجر. الباك: GET /categories */
export interface Category {
  _id: string;
  name: LocalizedText;
  /** بيتحول لرابط: /category/chairs */
  slug: string;
  description?: LocalizedText;
  image?: UploadedFile;
  sortOrder: number;
  isActive: boolean;
  showInNavbar: boolean;
}
