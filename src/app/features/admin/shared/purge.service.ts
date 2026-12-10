import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/api/api.service';

/** حذف نهائي: واحد (DELETE path/:id) أو الكل (DELETE path + {confirm:'DELETE_ALL'} — شرط الباك). */
@Injectable({ providedIn: 'root' })
export class PurgeService {
  private readonly api = inject(ApiService);
  one(path: string, id: string, suffix = ''): Observable<unknown> { return this.api.delete(`${path}/${encodeURIComponent(id)}${suffix}`); }
  all(path: string): Observable<unknown> { return this.api.delete(path, { confirm: 'DELETE_ALL' }); }
}
