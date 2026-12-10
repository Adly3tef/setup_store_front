import { Injectable, inject, signal } from '@angular/core';
import { parseApiError } from '../../../core/api/api-error';
import { ApiService } from '../../../core/api/api.service';
import { ApiResponse } from '../../../core/api/api-response';
import { ChatMessage, ChatReply } from './chatbot.models';

const ERRORS = {
  rate: 'بتبعت رسايل كتير، استنى شوية وجرّب تاني.',
  generic: 'حصلت مشكلة، حاول تاني بعد شوية.',
  offline: 'مفيش اتصال بالسيرفر، تأكد من النت وجرّب تاني.',
} as const;

/** حالة الشات (في الذاكرة بس، بتفضل طول ما الصفحة مفتوحة حتى لو اتنقلت بين الصفحات). */
@Injectable({ providedIn: 'root' })
export class ChatbotService {
  private readonly api = inject(ApiService);
  private seq = 0;

  readonly messages = signal<ChatMessage[]>([]);
  readonly busy = signal(false);
  private welcomed = false;

  private push(m: Omit<ChatMessage, 'id'>): void { this.messages.update((l) => [...l, { ...m, id: ++this.seq }]); }

  /** أول رسالة (مرة واحدة): ترحيب الباك + الأزرار السريعة */
  welcome(): void {
    if (this.welcomed) return;
    this.welcomed = true;
    this.busy.set(true);
    this.api.get<ApiResponse<ChatReply>>('/chatbot/welcome', { lang: 'ar' }).subscribe({
      next: (r) => { this.push({ from: 'bot', text: r.data.reply, data: r.data }); this.busy.set(false); },
      error: () => { this.welcomed = false; this.push({ from: 'bot', text: 'أهلًا بيك! اكتب سؤالك وأنا هساعدك.', error: true }); this.busy.set(false); },
    });
  }

  send(raw: string): void {
    const message = raw.trim().slice(0, 300);
    if (!message || this.busy()) return;
    this.push({ from: 'user', text: message });
    this.busy.set(true);
    this.api.post<ApiResponse<ChatReply>>('/chatbot/message', { message }).subscribe({
      next: (r) => { this.push({ from: 'bot', text: r.data.reply, data: r.data }); this.busy.set(false); },
      error: (e: unknown) => {
        const status = parseApiError(e)?.status ?? 0;
        this.push({ from: 'bot', error: true, text: status === 429 ? ERRORS.rate : status === 0 ? ERRORS.offline : ERRORS.generic });
        this.busy.set(false);
      },
    });
  }
}
