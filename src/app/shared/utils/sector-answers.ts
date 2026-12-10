import { SectorAnswer } from '../models/fitout';
import { SectorFormField } from '../models/sector';
import { localized } from './localized';

/** إجابة حقل من فورم القطاع كنص للعرض (الاختيارات بأسمائها، نعم/لا للـ boolean). فاضي لو مفيش إجابة. */
export function formatAnswer(field: SectorFormField, value: SectorAnswer | undefined): string {
  if (value === undefined || value === null || value === '') return '';
  const option = (v: string) => localized(field.options?.find((o) => o.value === v)?.label, v);
  switch (field.fieldType) {
    case 'select': return option(String(value));
    case 'multiselect': return Array.isArray(value) ? value.map(option).join('، ') : '';
    case 'boolean': return value ? 'نعم' : 'لا';
    default: return String(value);
  }
}
