/** المستخدم زي ما الباك بيرجّعه (من غير الباسورد) */
export interface AuthUser {
  _id: string;
  name: string;
  phone: string;
  email: string;
  role: 'customer' | 'admin' | 'employee';
  isActive: boolean;
  lastLoginAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

/** رد الباك على signup و login: { success, data: user, token } */
export interface AuthApiResponse {
  success: true;
  data: AuthUser;
  token: string;
}

/** الجلسة اللي بنحتفظ بيها في الفرونت */
export interface AuthSession {
  token: string;
  user: AuthUser;
}

/** POST /auth/signup — الإيميل إجباري وبيتأكد تطابق الباسورد في الباك كمان */
export interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

/** POST /auth/login — بالإيميل وكلمة المرور */
export interface LoginPayload {
  email: string;
  password: string;
}
