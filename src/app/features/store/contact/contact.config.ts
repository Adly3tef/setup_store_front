export const CONTACT_TEXT = {
  title: 'تواصل معنا',
  subtitle: 'يسعدنا نسمع منك. اختار الطريقة الأنسب ليك.',
  phone: 'اتصل بينا',
  whatsapp: 'واتساب',
  whatsappCta: 'ابعتلنا رسالة',
  email: 'البريد الإلكتروني',
  address: 'العنوان',
  hours: 'مواعيد العمل',
  social: 'تابعنا',
  empty: 'بيانات التواصل هتتضاف قريب.',
} as const;

export const SOCIAL_LABELS = {
  facebook: 'فيسبوك',
  instagram: 'إنستجرام',
  youtube: 'يوتيوب',
  tiktok: 'تيك توك',
} as const;

export { safeUrl, whatsappUrl } from '../../../shared/utils/contact-links';
