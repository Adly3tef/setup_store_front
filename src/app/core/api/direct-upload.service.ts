import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, concatMap, from, map, throwError, toArray } from 'rxjs';
import { ApiService } from './api.service';

export type UploadFolder = 'products' | 'quotation' | 'fitout' | 'settings' | 'banners' | 'sectors' | 'categories';
/** اللي بنبعته للباك بعد الرفع: هو بيتأكد من الملف مع Cloudinary قبل ما يقبله */
export interface DirectUploadRef { publicId: string; resourceType: 'image' | 'raw'; originalName: string }

interface SignResponse {
  data: { uploadUrl: string; apiKey: string; signature: string; params: Record<string, string | number>; resourceType: 'image' | 'raw'; maxBytes: number };
}

/**
 * رفع مباشر من المتصفح لـ Cloudinary (من غير ما الملف يعدّي على الباك).
 * ده اللي بيتخطى حد 4.5MB بتاع Vercel: الباك بيوقّع بس، وبعدها بنبعتله أسماء الملفات (JSON صغير).
 */
@Injectable({ providedIn: 'root' })
export class DirectUploadService {
  private readonly api = inject(ApiService);
  private readonly http = inject(HttpClient);

  /** بيرفع الملفات واحد ورا التاني ويرجّع مراجعها بنفس الترتيب */
  upload(folder: UploadFolder, files: File[]): Observable<DirectUploadRef[]> {
    return from(files).pipe(
      concatMap((file) => this.uploadOne(folder, file)),
      toArray(),
    );
  }

  private uploadOne(folder: UploadFolder, file: File): Observable<DirectUploadRef> {
    const ext = (file.name.split('.').pop() ?? '').toLowerCase();
    return this.api.post<SignResponse>('/uploads/sign', { folder, ext }).pipe(
      concatMap(({ data: s }) => {
        if (file.size > s.maxBytes) {
          return throwError(() => this.fail(`الملف "${file.name}" أكبر من ${Math.round(s.maxBytes / 1048576)} ميجا`));
        }
        const form = new FormData();
        form.append('api_key', s.apiKey);
        form.append('signature', s.signature);
        for (const [key, value] of Object.entries(s.params)) form.append(key, String(value));
        form.append('file', file, file.name);
        // الرابط ده برّه الـ API بتاعنا، فالـ interceptor مش بيضيف عليه التوكن
        return this.http.post<{ public_id: string; resource_type: string }>(s.uploadUrl, form).pipe(
          map((r) => ({ publicId: r.public_id, resourceType: s.resourceType, originalName: file.name })),
          catchError(() => throwError(() => this.fail('تعذّر رفع الملف. اتأكد من الاتصال وجرّب تاني'))),
        );
      }),
    );
  }

  private fail(message: string): HttpErrorResponse {
    return new HttpErrorResponse({ status: 400, error: { success: false, message } });
  }
}
