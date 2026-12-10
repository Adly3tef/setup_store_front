import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { CART_TOKEN_HEADER, readCartToken } from './cart-token';

/** بيضيف توكن سلة الزائر لنداءات /cart بس (مش لأي طلب تاني). */
export const cartTokenInterceptor: HttpInterceptorFn = (req, next) => {
  const token = readCartToken();
  const isCartCall = req.url === `${environment.apiUrl}/cart` || req.url.startsWith(`${environment.apiUrl}/cart/`);
  return token && isCartCall ? next(req.clone({ setHeaders: { [CART_TOKEN_HEADER]: token } })) : next(req);
};
