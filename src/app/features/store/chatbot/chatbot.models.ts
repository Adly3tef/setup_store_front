import { LocalizedText } from '../../../shared/models/localized-text';

export interface ChatContact {
  phone: string | null;
  whatsapp: string | null;
  whatsappLink: string | null;
  workingHours?: string | null;
  address?: string | null;
}

export interface ChatProduct {
  name: LocalizedText;
  slug: string;
  category: { name: LocalizedText; slug: string } | null;
  image: string | null;
  /** بالقرش */
  originalPrice: number;
  unitPrice: number;
  hasActiveDiscount: boolean;
  availability: 'in_stock' | 'low_stock' | 'out_of_stock';
}

export interface ChatCategory { name: LocalizedText; slug: string }

/** رد POST /chatbot/message و GET /chatbot/welcome */
export interface ChatReply {
  intent: string;
  language: 'ar' | 'en';
  reply: string;
  contact: ChatContact;
  quickReplies: string[];
  products?: ChatProduct[];
  categories?: ChatCategory[];
  actions?: { type: 'fitout'; sectorSlug?: string }[];
}

export interface ChatMessage {
  id: number;
  from: 'bot' | 'user';
  text: string;
  /** رد البوت الكامل (منتجات، أقسام، تواصل...) */
  data?: ChatReply;
  error?: boolean;
}
