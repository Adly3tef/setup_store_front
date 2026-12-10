// بيئة التطوير. الطلبات بتروح لنفس عنوان الموقع (/api) وproxy.conf.json بيحوّلها للباك على جهازك،
// فمفيش مشاكل CORS. لو الباك على بورت تاني غيّره في proxy.conf.json.
export const environment = {
  production: false,
  apiUrl: '/api',
};
