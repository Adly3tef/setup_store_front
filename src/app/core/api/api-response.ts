/** رد الباك الناجح: { success, data } */
export interface ApiResponse<T> {
  success: true;
  data: T;
}

/** رد القوايم: { success, count, data: [...] } */
export interface ApiListResponse<T> extends ApiResponse<T[]> {
  count?: number;
}

/** معلومات الصفحات اللي الباك بيرجّعها مع القوايم المقسّمة: { page, limit, total, pages } */
export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

/** رد القوايم المقسّمة لصفحات (مثلاً GET /products) */
export interface ApiPagedResponse<T> extends ApiListResponse<T> {
  meta: PageMeta;
}
