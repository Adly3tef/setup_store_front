/** ملف مرفوع (صورة قسم، لوجو، ...) زي ما الباك بيرجّعه. الـ url هو اللي بنعرضه. */
export interface UploadedFile {
  key: string;
  url: string;
  mimeType?: string;
  size?: number;
  originalName?: string;
}
