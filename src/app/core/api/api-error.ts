import { HttpErrorResponse } from '@angular/common/http';

/** خطأ في حقل معيّن، بالشكل اللي الباك بيرجّعه في errors[] */
export interface ApiFieldError {
  field: string;
  message: string;
}

/** شكل رد الباك لما يحصل خطأ: { success: false, message, errors? } */
export interface ApiErrorBody {
  success: false;
  message: string;
  errors?: ApiFieldError[];
}

export interface ParsedApiError {
  /** 0 = السيرفر مش واصل ليه (إنترنت/سيرفر واقع) */
  status: number;
  message: string;
  fieldErrors: ApiFieldError[];
  /** لو القيمة مكررة (409): اسم الحقل (phone, email, ...) */
  duplicateField: string | null;
}

const DUPLICATE_RE = /^Duplicate value for (\w+)$/;

/** بيحوّل أي خطأ HTTP لشكل موحّد. بيرجّع null لو الخطأ مش من HTTP. */
export function parseApiError(err: unknown): ParsedApiError | null {
  if (!(err instanceof HttpErrorResponse)) return null;

  const body = (err.error ?? {}) as Partial<ApiErrorBody>;
  const message = typeof body.message === 'string' ? body.message : '';
  const fieldErrors = Array.isArray(body.errors)
    ? body.errors.filter((e): e is ApiFieldError => typeof e?.field === 'string')
    : [];
  const duplicateField = err.status === 409 ? DUPLICATE_RE.exec(message)?.[1] ?? null : null;

  return { status: err.status, message, fieldErrors, duplicateField };
}
