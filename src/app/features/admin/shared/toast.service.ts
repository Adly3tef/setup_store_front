import { Injectable, signal } from '@angular/core';

export interface Toast { id: number; kind: 'success' | 'error'; text: string }

/** إشعارات صغيرة بتختفي لوحدها (نجاح/فشل العمليات). بتتعرض في ToastHost جوّا الشيل. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private seq = 0;
  private readonly _items = signal<Toast[]>([]);
  readonly items = this._items.asReadonly();

  success(text: string): void { this.push('success', text, 3500); }
  error(text: string): void { this.push('error', text, 6000); }

  dismiss(id: number): void { this._items.update((l) => l.filter((t) => t.id !== id)); }

  private push(kind: Toast['kind'], text: string, ms: number): void {
    const id = ++this.seq;
    // نفس الرسالة متتكررش فوق بعض، وأقصى عدد 3
    this._items.update((l) => [...l.filter((t) => t.text !== text).slice(-2), { id, kind, text }]);
    setTimeout(() => this.dismiss(id), ms);
  }
}
