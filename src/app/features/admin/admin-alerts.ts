import { Injectable, inject, signal } from '@angular/core';
import { AdminSalesService } from './admin-sales.service';

/** عدد الإشعارات غير المقروءة للجرس. بيتحدّث عند الطلب (الشل بيعمل polling دقيقة). */
@Injectable({ providedIn: 'root' })
export class AdminAlerts {
  private readonly service = inject(AdminSalesService);
  readonly unread = signal(0);
  refresh(): void { this.service.unreadCount().subscribe({ next: (n) => this.unread.set(n), error: () => undefined }); }
}
