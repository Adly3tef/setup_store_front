import { LocalizedText } from '../models/localized-text';

/** النص العربي (لغة الموقع حالياً). لو فاضي بيرجّع fallback. لو ضفنا لغات بعدين نغيّر هنا بس. */
export function localized(text: LocalizedText | null | undefined, fallback = ''): string {
  return text?.ar?.trim() || fallback;
}
