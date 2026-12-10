# بنية المشروع

```
src/
├─ styles.css            ← نقطة دخول الستايلات (بتعمل @import للملفات اللي تحت)
├─ styles/
│  ├─ tokens.css         ← الألوان والخطوط والحركة (متغيرات CSS)
│  ├─ base.css           ← reset والأساسيات
│  ├─ forms.css          ← الحقول والأزرار والأخطاء والـ autofill (مشتركة لكل الصفحات)
│  └─ ui.css             ← .container و .icon-btn و .panel و --page-bg (خلفية المتجر الرمادية الفاتحة)
├─ environments/         ← رابط الـ API (تطوير / إنتاج)
└─ app/
   ├─ app.*              ← الكمبوننت الرئيسي + app.config.ts (providers) + app.routes.ts
   ├─ core/              ← خدمات تتعمل مرة واحدة للتطبيق كله (singletons)
   │  ├─ api/            ← ApiService: كل نداءات HTTP بتعدي منه
   │  ├─ config/         ← إعدادات عامة (اسم المتجر)
   │  ├─ cart/           ← CartService (حالة السلة كاملة + إضافة/تعديل/حذف/تفريغ/كوبون + دمج سلة الزائر بعد الدخول) + cart.messages.ts (رسايل عربي) + توكن سلة الزائر (x-cart-token)
   │  └─ auth/           ← AuthService (حالة الدخول) + interceptor (Bearer token) + authGuard
   ├─ shared/            ← حاجات بتتستخدم في أكتر من feature
   │  ├─ ui/             ← كمبوننتات مشتركة (icon-sprite...)
   │  ├─ models/         ← شكل الداتا اللي بترجع من الباك (Category, StoreSettings)
   │  ├─ validators/     ← فاليديترز الفورمات (موبايل، إيميل، تطابق حقلين)
   │  ├─ pipes/          ← img.pipe.ts (`url | img:480`: بيصغّر صور Cloudinary بـ f_auto,q_auto,w_N)
   │  └─ utils/          ← دوال مساعدة (phone, image-url.optimizeImage, contact-links...)
   └─ features/          ← كل قسم في الموقع له فولدر مستقل
      ├─ store/                    ← صفحات المتجر (فيها الناف بار)
      │  ├─ store.routes.ts        ← راوتس المتجر (أي صفحة جديدة تتحط هنا)
      │  ├─ store-shell/           ← الإطار: الناف بار فوق + الصفحة تحته
      │  ├─ catalog.service.ts     ← أقسام/إعدادات الموقع من الباك (GET /categories?navbar=true و GET /settings)
      │  ├─ store-paths.ts         ← مسارات صفحات المتجر (مكان واحد)
      │  ├─ home/                  ← الصفحة الرئيسية (كل قسم فيها كمبوننت لوحده)
      │  │  ├─ home.ts             ← بيجمّع الأقسام بالترتيب
      │  │  ├─ home.service.ts     ← داتا الرئيسية من الباك (GET /api/home، طلب واحد بيتشارك بين الأقسام)
      │  │  ├─ home.models.ts      ← شكل رد /home
      │  │  ├─ home.config.ts      ← عناوين الأقسام وأقصى عدد كروت لكل قسم
      │  │  ├─ hero/               ← اللافتة الرئيسية (صور متحركة بتقف نهائيًا بعد أول تفاعل يدوي، خلفية سادة من غير blend)
      │  │  │  ├─ hero.ts/html/css, hero.config.ts (النصوص وحدود المدة), hero-slide.ts, banner-link.ts
      │  │  ├─ showcase/           ← 3 كروت أقسام (كل كارت 4 منتجات) + كارت دعوة، تحت اللافتة
      │  │  ├─ trust/              ← شريط الثقة (شحن/ضمان/دعم)
      │  │  ├─ category-strip/     ← دواير الأقسام (صور مصغّرة)
      │  │  ├─ rows/               ← صفوف منتجات أفقية: rows.ts (بيوزّع من pool واحدة من غير تكرار) + product-row.ts (سحب/أسهم، السكرول برا الـzone بـrAF)
      │  │  ├─ sectors/            ← "جهّز منشأتك حسب نشاطها"
      │  │  ├─ steps/ · contact/   ← خطوات التجهيز وتواصل سريع
      │  │  └─ section-head/       ← عنوان القسم + "عرض الكل"
      │  ├─ product-list/          ← /store و /category/:slug و /offers و /search (نفس الكمبوننت، النوع من data.kind في الراوت)
      │  │  ├─ product-list.ts/html/css ← الصفحة والفلاتر (الحالة كلها في الرابط)
      │  │  ├─ product-list.query.ts    ← الرابط ⇄ فلاتر الباك (الأسعار بالجنيه في الرابط وبالقرش للباك)
      │  │  ├─ product-list.config.ts   ← الترتيبات والنصوص وعدد المنتجات في الصفحة
      │  │  └─ pagination/              ← ترقيم الصفحات
      │  ├─ product-details/       ← /product/:slug (معرض صور + سعر + كمية + مواصفات + منتجات مشابهة)
      │  │  ├─ product-details.ts/html/css, product-details.config.ts (نصوص وحدود)
      │  │  └─ gallery/            ← معرض الصور
      │  ├─ cart/                  ← /cart: السطور (cart-item/) + ملخص الطلب والكوبون (order-summary/) + cart.config.ts (النصوص)
      │  ├─ checkout/              ← /checkout: بيانات الشحن + ملاحظات + مراجعة الطلب → POST /orders (محمي بـ authGuard). checkout.config.ts = النصوص والمحافظات ورسايل الأخطاء
      │  ├─ fitout/                ← تجهيز المنشآت: fitout.service.ts (كل نداءات /sectors و /fitout-requests)، fitout.config.ts (النصوص وحدود الرفع)، fitout-status.ts، fitout-home/ (/fitout)، sector-page/ (/fitout/:slug + منتجات القطاع)، request-form/ (/fitout/request/:id: الفورم + حقول القطاع الديناميكية + attachments-panel/)
      │  ├─ top-bar/               ← الشريط الرفيع فوق الناف بار (topBarText من /settings، بيختفي لو فاضي)
      │  ├─ contact/               ← /contact: بيانات التواصل من /settings (contact.config.ts = النصوص)
      │  ├─ legal/                 ← /terms و /privacy: النص كله في legal.config.ts (نص مبدئي يتراجع قبل الإطلاق)
      │  ├─ not-found/             ← صفحة 404 (آخر راوت في app.routes.ts)
      │  ├─ account/               ← /account (محمي بـ authGuard) وفيه كمان fitout-requests/ (قايمة طلبات التجهيز) و fitout-details/ (التفاصيل وعروض الأسعار والإلغاء): account.routes.ts + account-layout (قايمة جانبية) + profile (بياناتي وتغيير كلمة المرور) + orders (/account/orders بفلتر الحالة وترقيم) + order-details (/account/orders/:id وإلغاء الطلب). account.messages.ts = كل النصوص ورسايل الأخطاء
      │  ├─ order-status-badge/    ← شارة حالة الطلب الملوّنة (order-status.ts فيه أسماء الحالات والمراحل)
      │  ├─ pagination/            ← ترقيم الصفحات المشترك (القايمة وطلباتي)
      │  ├─ order-success/         ← /order-success/:id بعد إتمام الطلب (رقم الطلب والعنوان والإجمالي)
      │  ├─ orders.service.ts      ← POST /orders و GET /orders/:id
      │  ├─ order-status.ts        ← أسماء حالات الطلب وطريقة الدفع بالعربي
      │  ├─ order-totals/          ← أسطر المجموع/الخصم/الشحن/الإجمالي (مشترك: السلة والطلب ونجاح الطلب)
      │  ├─ quantity-stepper/      ← اختيار الكمية +/− (مشترك: صفحة المنتج والسلة)
      │  ├─ add-to-cart/           ← زرار "أضف للسلة" وحالته (مشترك بين الكارت وصفحة المنتج)
      │  ├─ products.service.ts    ← GET /products (الفلاتر والترقيم)
      │  ├─ product-card/          ← كارت المنتج (سعر/خصم/أضف للسلة) — مشترك بين صفحات المتجر
      │  ├─ footer/                ← الفوتر (من إعدادات الموقع)
      │  └─ navbar/
      │     ├─ navbar.ts/html/css  ← الناف بار كامل (الصفين)
      │     └─ navbar.config.ts    ← الروابط والنصوص والمسارات (عدّل منها)
      └─ auth/
         ├─ auth.routes.ts       ← راوتس القسم: /login و /register
         ├─ auth-mode.ts         ← النوع 'login' | 'register'
         ├─ auth-form.base.ts    ← المشترك بين الفورمين (حالة الإرسال، الأخطاء، إظهار الباسورد)
         ├─ auth-form.css        ← الستايل المشترك بين الفورمين
         ├─ auth.messages.ts     ← نصوص الأخطاء
         ├─ auth-layout/         ← الإطار: الكارت + الكرسي/الكنبة + حركة التبديل
         ├─ forgot-password/     ← /forgot-password: 3 خطوات (إيميل ← كود ← كلمة جديدة) في كمبوننت واحد. forgot-password.messages.ts = النصوص والأخطاء
         ├─ login/               ← صفحة تسجيل الدخول:  login.ts / login.html / login.css
         ├─ register/            ← صفحة إنشاء حساب:   register.ts / register.html / register.css
         │                         (+ password-strength.ts)
         └─ scene/               ← المجسم ثلاثي الأبعاد (three.js)
```

## لوحة التحكم (`features/admin/`) — `/admin`

محمية بـ `core/auth/admin.guard.ts` (canMatch: الكود مابيتحمّلش لغير الأدمن) + الباك بيحمي كل endpoint. كلها lazy.

```
features/admin/
├─ admin.routes.ts        ← مسارات الشاشات (أبناء AdminShell)
├─ admin-paths.ts         ← الروابط في مكان واحد
├─ admin.nav.ts           ← عناصر القايمة الجانبية
├─ admin.models.ts        ← موديلات الأدمن (AdminOrder, AdminQuotation, Dashboard...)
├─ admin-*.service.ts     ← نداءات الباك (orders / fitout+quotations / dashboard)
├─ shell/                 ← الإطار + ستايل كل .adm-* (ViewEncapsulation.None)
├─ shared/                ← listResource (فلاتر/ترقيم من الرابط)، ActionRunner (busy/إشعار/خطأ)،
│                           confirm-dialog، search-box، page-header، state-box، toast
├─ dashboard/             ← المؤشرات + رسم SVG (bar-chart) محمّل بـ @defer
├─ orders/                ← قايمة + تفاصيل (تقدّم الحالة، تحصيل، إلغاء)
├─ fitout/                ← قايمة + تفاصيل + panels: عروض الأسعار، المكالمات، الدفعات
├─ categories/            ← قايمة + فورم جانبي + ترتيب + صورة
├─ products/              ← قايمة (بحث/فلاتر/مخزون سريع) + فورم كامل + صور (bilingual-list, product-images)
├─ sectors/               ← قطاعات + محرر حقول فورم التجهيز (form-fields-editor)
├─ banners/               ← بانرات: ترتيب + جدولة + رابط الزرار + صورة
├─ coupons/               ← قايمة + فورم (كود ثابت بعد الإنشاء، نسبة/ثابت)
├─ users/                 ← العملاء: قايمة + تفاصيل + إيقاف/تفعيل + تغيير كلمة السر
├─ settings/              ← إعدادات الموقع + اللوجو
└─ audit/                 ← سجل عمليات الأدمن (قراءة فقط)
```

- **قايمة جديدة:** `listResource(['status','q'], (q) => service.list(q))` وخلاص: الفلاتر في الرابط، والطلب القديم بيتلغي.
- **زرار إجراء:** `act.run('key', request$, { ok: 'رسالة', done })` (بيتعامل مع busy وfail).
- **تأكيد/سبب:** `<adm-confirm>`.
- **ممنوع** استيراد حاجة من `features/store`. العناصر المشتركة (Pagination، شارات الحالة، labels) في `shared/`.
- **الفلوس** بالقرش في الباك وبالجنيه في الفورم (التحويل في الـ payload). التواريخ بتتحوّل بـ `shared/date-input.ts`.
- **الصور:** `checkImage()` قبل الرفع (JPG/PNG/WEBP ≤ 5MB).

## "عايز أعدّل ... فين؟"

| عايز تعدّل | الملف |
|---|---|
| **لوحة التحكم**: ستايل عام | `features/admin/shell/admin-shell.css` |
| **لوحة التحكم**: قايمة جانبية / شاشة جديدة | `admin.nav.ts` + `admin.routes.ts` |
| **لوحة التحكم**: حقول فورم التجهيز للقطاع | `features/admin/sectors/form-fields-editor.*` |
| **لوحة التحكم**: قواعد الكوبون | `features/admin/coupons/coupon-form.ts` |
| **لوحة التحكم**: إجراءات طلب التجهيز (حالات/نصوص) | `features/admin/fitout/fitout-admin.config.ts` |
| حقول/نصوص/شكل صفحة **الدخول** | `features/auth/login/` |
| نصوص/خطوات صفحة **استرجاع كلمة المرور** | `features/auth/forgot-password/` |
| حقول/نصوص/شكل صفحة **التسجيل** | `features/auth/register/` |
| فاليديشن حقل | `shared/validators/form.validators.ts` (والرسالة في `auth.messages.ts`) |
| اسم المتجر | `core/config/store.ts` |
| الكرسي (اللون/الشكل) | `features/auth/scene/wooden-chair.ts` |
| الكنبة / حجم الكرسي في المشهد | `features/auth/scene/seat-scene.ts` (`MODELS`) |
| شكل الكارت وحركة التبديل | `features/auth/auth-layout/` |
| شكل الحقول والأزرار في كل الموقع | `src/styles/forms.css` |
| الألوان والخطوط | `src/styles/tokens.css` |
| مسار صفحة من صفحات المتجر | `features/store/store-paths.ts` |
| ألوان اللافتة | `styles/tokens.css` (متغيرات `--hero-*`) |
| شارة "عرض مميز" / الزرار التاني / حدود مدة التبديل | `features/store/home/hero/hero.config.ts` |
| مدة ظهور كل صورة (ثابتة لحد ما الباك يضيف الحقل) | `features/store/home/hero/hero.config.ts` (`HERO_DEFAULT_AUTOPLAY_MS`) |
| شكل اللافتة | `features/store/home/hero/hero.html` و `hero.css` |
| الروابط الرئيسية / نص زرار "جهز منشأتك" / مسارات السلة والحساب | `features/store/navbar/navbar.config.ts` |
| شكل الناف بار (لوجو/بحث/أيقونات/أقسام/موبايل) | `features/store/navbar/navbar.html` و `navbar.css` |
| من فين بتيجي الأقسام واللوجو واسم الشركة | `features/store/catalog.service.ts` (والأدمن بيغيّرها من الباك) |
| عناوين أقسام الرئيسية / عدد الكروت في كل قسم | `features/store/home/home.config.ts` |
| ترتيبات/نصوص/عدد المنتجات في قايمة المنتجات | `features/store/product-list/product-list.config.ts` |
| شكل كارت المنتج | `features/store/product-card/` |
| الفوتر | `features/store/footer/` |
| نصوص وإعدادات تجهيز المنشآت (خطوات، أنواع المرفقات، حدود الرفع) | `features/store/fitout/fitout.config.ts` |
| رسايل أخطاء فورم الطلب والترجمة | `features/store/fitout/request-form/request-form.messages.ts` |
| نص الشروط والأحكام وسياسة الخصوصية | `features/store/legal/legal.config.ts` |
| نصوص صفحة التواصل وأسماء السوشيال | `features/store/contact/contact.config.ts` |
| نصوص صفحات حسابي (بياناتي، طلباتي، تفاصيل الطلب والإلغاء) | `features/store/account/account.messages.ts` |
| أسماء حالات الطلب وألوانها ومراحلها | `features/store/order-status.ts` |
| نصوص صفحة الطلب والمحافظات ورسايل أخطاء الطلب | `features/store/checkout/checkout.config.ts` |
| رسايل أخطاء السلة والكوبون | `core/cart/cart.messages.ts` |
| نصوص صفحة السلة وملخص الطلب ومشاكل السطور | `features/store/cart/cart.config.ts` |
| رابط الباك | `src/environments/` |
| نداءات تسجيل الدخول/التسجيل للباك | `core/auth/auth.service.ts` |

## تنبيه: أسماء كلاسات عامة محجوزة

`styles/forms.css` و`ui.css` فيهم كلاسات عامة (`.box` `.check` `.error` `.hint` `.alert` `.field` `.control` `.link` `.eye` `.submit` `.container` `.ico` `.sr-only`).
أي كلاس بنفس الاسم في ستايل كمبوننت هيتأثر بيها، فاستخدم أسماء مميزة (زي `.in-stock` و`.info-box` و`.fail`).

## قواعد بسيطة

- **feature مايستوردش من feature تاني.** لو حاجة اتحتاجت في قسمين انقلها لـ `shared/` (أو `core/` لو خدمة).
- **core / shared مايستوردوش من features.**
- كل feature ليه `xxx.routes.ts` و بيتحمّل lazy من `app.routes.ts`.
- نداءات الباك دايماً عن طريق `ApiService` (أو service بتستخدمه)، مش `HttpClient` مباشرة في الكمبوننت.
- الستايل المشترك (حقول/أزرار/ألوان) في `src/styles/`، وستايل الصفحة نفسها في ملف الكمبوننت.
- نصوص الأخطاء والرسائل في ملف `*.messages.ts` جنب الـ feature، مش جوه الكمبوننت.

## إضافة قسم جديد (مثال: products)

1. أنشئ `features/products/` فيه `products.routes.ts` (`export const PRODUCTS_ROUTES: Routes = [...]`) وفولدر لكل صفحة باسمها (مثلاً `product-list/` و `product-details/`).
2. ضيف في `app.routes.ts` قبل الـ `**`:
   `{ path: 'products', loadChildren: () => import('./features/products/products.routes').then(m => m.PRODUCTS_ROUTES) }`
3. لو محتاج تسجيل دخول: `canActivate: [authGuard]`.
4. الأيقونات: ضيف `<symbol id="i-اسم">` في `shared/ui/icon-sprite/icon-sprite.html` واستخدمها بـ `<svg class="ico"><use href="#i-اسم" /></svg>`.

## الباك المتوقع (auth)

`POST /auth/register` و `POST /auth/login` بيرجّعوا `{ token, user }` (الشكل في `core/auth/auth.models.ts`).
لو الباك بيرجّع شكل مختلف عدّل الملف ده بس. بعد النجاح فيه TODO في `auth-form.base.ts` (دالة `send`) لتوجيه المستخدم.

## الكرسي والكنبة

- الكرسي: مبني بالكود في `features/auth/scene/wooden-chair.ts` (الألوان في أول `buildWoodenChair`).
- الكنبة: موديل `public/models/GlamVelvetSofa.glb`.

## ربط الدخول والتسجيل بالباك (شغّال)

**التشغيل:** شغّل الباك (`npm run dev` في فولدر الباك، بورت 5000) وبعدين `npm start` هنا. في التطوير الطلبات بتروح لـ `/api`
و`proxy.conf.json` بيحوّلها للباك، فمفيش CORS. لو الباك على بورت تاني غيّره في `proxy.conf.json`.

| الفرونت | الباك | ملاحظات |
|---|---|---|
| تسجيل حساب | `POST /api/auth/signup` | `{ name, phone, password, email? }` — الإيميل اختياري |
| تسجيل الدخول | `POST /api/auth/login` | `{ phone, password }` — بالموبايل بس |
| التأكد من الجلسة عند فتح الموقع | `GET /api/auth/me` | لو التوكن انتهى بتتمسح الجلسة من غير تحويل |

الرد: `{ success, data: user, token }`. الخطأ: `{ success: false, message, errors?: [{ field, message }] }`.

**الملفات المسؤولة:**

| الملف | بيعمل إيه |
|---|---|
| `core/auth/auth.service.ts` | النداءات والجلسة (token/user) و`refresh()` |
| `core/auth/auth.models.ts` | شكل الداتا المتبادلة مع الباك |
| `core/api/api-error.ts` | بيقرا أخطاء الباك بشكل موحّد (يتستخدم في أي feature) |
| `core/auth/return-url.ts` | بيرجّع المستخدم لصفحته بعد الدخول، ويرفض الروابط الخارجية |
| `core/auth/auth.guard.ts` | `authGuard` يحمي صفحة بتسجيل الدخول، و`guestGuard` للـ login/register |
| `features/auth/auth.messages.ts` | كل الرسائل العربي (حقول + أخطاء الباك) |
| `features/auth/auth-form.base.ts` | الإرسال، عرض خطأ الباك تحت الحقل، التوجيه بعد النجاح |

**سلوكيات مهمة:**
- أخطاء الباك (إنجليزي) بتتحوّل لعربي وبتظهر تحت الحقل نفسه (مثلاً "رقم الموبايل ده مسجّل بالفعل") وبتختفي أول ما المستخدم يعدّله.
- بعد النجاح بيروح للرئيسية، أو للصفحة اللي كان رايحلها لو دخل من رابط فيه `returnUrl` (الـ `authGuard` بيضيفه).
- المسجّل دخول لو فتح `/login` أو `/register` بيرجع للرئيسية.
- **الناف بار:** الأقسام من `GET /api/categories?navbar=true` (المفعّلة والمعلّمة "تظهر في الناف بار" بس، بترتيب `sortOrder`)، واسم الشركة واللوجو من `GET /api/settings`. لو الباك مش متاح الناف بار بيشتغل بالاسم الافتراضي وبدون أقسام.
- **للإنتاج:** غيّر `apiUrl` في `environment.production.ts` وضيف دومين الموقع في `CORS_ORIGINS` في `.env` بتاع الباك.

## اللافتة الرئيسية (Hero)

- **الشكل:** صورة على الشمال ونص على اليمين (العكس على الموبايل: الصورة فوق). بتتبدّل تلقائي كل 3 ثواني بحركة هادية (المدة هتتحكم فيها من الداش بورد، دلوقتي ثابتة من `HomeService.heroAutoplayMs()`)، وبتقف لما تقف عليها بالماوس أو الكيبورد، وبتتبدّل بالسحب على الموبايل، وبتحترم إعداد "تقليل الحركة" في الجهاز.
- **الداتا من الباك:** `GET /api/home` ← `data.banners` (البانرات الشغّالة بس: مفعّلة، ليها صورة، في ميعادها، مرتبة). لو مفيش بانرات أو حصل خطأ اللافتة بتتخفى، وأثناء التحميل بيظهر مكانها شكل رمادي هادي.
- **إضافة بانر للتجربة** (لسه مفيش لوحة تحكم): سجّل دخول بيوزر `role: admin` ← `POST /api/banners` بـ `{ title: { ar }, subtitle: { ar }, buttonText: { ar }, linkType, linkValue, sortOrder }` ← `POST /api/banners/:id/image` (multipart، الحقل `image`). صور تجريبية جاهزة في `sample-data/hero/`.
- **مدة التبديل:** ثابتة 3 ثواني لأن الباك لسه مفيهوش حقل ليها (`HomeService.heroAutoplayMs()`).
- **الزرار الأساسي** بيروح حسب `linkType`: `category` ← `/category/<slug>`، `product` ← `/product/<slug>`، `sector` ← `/fitout/<slug>`، `fitout` ← `/fitout?sector=<slug>`، `url` ← المسار أو رابط https. لو `none` مفيش زرار أساسي.
- **مش في الباك:** شارة "عرض مميز" والزرار التاني "جهز منشأتك"، فهم ثوابت في `hero.config.ts`.


## قواعد الأداء والتصميم (المتجر)

- الصور: دايمًا `| img:<عرض>` للصور اللي جاية من Cloudinary (الكارت 480، الصف 300، السلة 200، المعرض 900/1600). الصور في الكروت `loading="lazy" decoding="async"`.
- مفيش scroll-driven animation ولا blend modes ولا تكبير في اللافتة. حركة الـhover في الكروت = تغيير لون الحدود بس.
- `content-visibility: auto` على كروت الشبكات الطويلة (صفحة المنتجات وصفحة القطاع) وعلى أقسام الرئيسية السفلية؛ **مش** على كروت الصفوف الأفقية (بتعمل قفزات وقت السحب).
- أي سكرول/ريسايز listener بيتسجل برا الـzone (`NgZone.runOutsideAngular`) وبـ`requestAnimationFrame` وباسيف.
- الناف بار لازق فوق 960px بس. أي Grid لازم `minmax(0, 1fr)` و`min-width: 0` عشان ما يتمددش أفقيًا.
- الكروت البيضا: `border: 1px solid #e3e6e6` + ظل خفيف، والحقول `#f7f8f8`.
