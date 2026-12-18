# NARAH — نارَة

بيتزا على نار الحطب. موقع مطعم كامل بالعربي (RTL): منيو، سلة وطلب، حساب عميل بطلباته،
ولوحة مشرف كاملة، مع باكند Express + MongoDB في `server/`.

Wood-fired pizza restaurant site: Arabic RTL storefront, cart and checkout, customer
account with order history, and a full admin dashboard (orders, menu, categories,
branches, site settings) over a real Express + Mongoose API.

---

## Demo logins

| الدور | البريد | كلمة المرور |
| --- | --- | --- |
| عميل | `demo@narah.sa` | `Demo@2026` |
| مشرف | `admin@narah.sa` | `Admin@2026` |

- حساب العميل: `/account.html` (ونفس الحساب يقدر يطلب ويشوف طلباته).
- المشرف: `/admin.html` (نفس البيانات في اللوحة والموقع، فأي تعديل يظهر فوراً).
- بيانات الدخول مكتوبة كذلك في صندوق التلميح داخل صفحتي الدخول.

## الصفحات

| الصفحة | إيه فيها |
| --- | --- |
| `index.html` | هيرو فرن الحطب، وعد التوصيل ٤٥ دقيقة، شريط الفروع، «الأكثر طلباً»، قصتنا، تقييمات العملاء، بانر طلب |
| `menu.html` | المنيو كامل بالتابات: بيتزا الحطب، مقبلات، سلطات، مشروبات، حلويات |
| `cart.html` | السلة + بيانات التوصيل + الدفع + تأكيد الطلب برقم أوردر |
| `account.html` | دخول/تسجيل + طلبات العميل وحالتها |
| `admin.html` | لوحة المشرف: نظرة عامة، الطلبات وحالاتها، المنيو (إضافة/تعديل/حذف)، الأقسام، الفروع، الإعدادات |

## إزاي الديمو شغال (اقرأ ده الأول)

النسخة المنشورة على GitHub Pages **ثابتة بدون سيرفر**. كل صنف وسعر وقسم وفرع وتقييم
ييجي من `js/seed-data.js` عبر طبقة البيانات `js/store.js`، والسلة والطلبات والحسابات
وتعديلات المشرف بتتحفظ في `localStorage`، فتقدر تطلب وتدخل بلوحة المشرف وتشوف الطلب.

الباكند الحقيقي في `server/` **مش مستخدم** في النسخة المنشورة. هو نفس التطبيق بس بقاعدة بيانات.

### تحويل الموقع على الـ API

في كل صفحة سطر واحد:

```html
<script>window.API_BASE = '';</script>
```

- فاضي → بيانات الـ seed + `localStorage` (اللي الديمو بيشتغل بيه).
- `window.API_BASE = 'https://api.example.com'` → الطبقة تنادي
  `https://api.example.com/api/narah/...`.

أي طلب بيفشل بيرجع للبيانات المحلية، فالديمو ما يبقاش فاضي أبداً.

## الباكند (server/)

```
server/
  app.js              createApp() — تصدير التطبيق بدون listen
  index.js            سيرفر تطوير مستقل (npm start)
  router.js           راوتر كامل، بيت mount على /api/narah
  db.js               اتصال Mongoose (lazy, reusable)
  models.js           User, Category, Product, Branch, Review, Setting, Order
  middleware/auth.js  JWT: sign, attachUser, requireAuth, requireAdmin
  seed.js             يحمّل js/seed-data.js في MongoDB
```

مفاتيح البيئة: `MONGODB_URI`, `DB_NAME` (افتراضي `narah`), `JWT_SECRET`, `PORT`.

```bash
npm install
cp server/.env.example .env      # اكتب MONGODB_URI
npm run seed                     # نفس بيانات الديمو
npm start                        # http://localhost:4020
```

### المسارات (مounted at /api/narah)

| Method | Path | Auth | الوظيفة |
| --- | --- | --- | --- |
| GET | `/health` | – | فحص الخدمة |
| GET | `/site` | – | الإعدادات + الأقسام + الفروع + التقييمات |
| GET | `/products?category=&featured=` | – | الأصناف المتوفرة |
| GET | `/products/:id` | – | صنف واحد |
| GET | `/categories`, `/branches`, `/reviews` | – | القوائم |
| POST | `/orders` | اختياري | إنشاء طلب (الأسعار بتتحسب على السيرفر) |
| GET | `/orders/mine` | عميل | طلبات العميل |
| POST | `/auth/register`, `/auth/login` | – | JWT |
| GET | `/auth/me` | عميل | المستخدم الحالي |
| GET | `/admin/stats` | مشرف | أرقام اللوحة |
| GET | `/admin/orders` · PATCH `/admin/orders/:id` | مشرف | الطلبات والحالة |
| GET/POST | `/admin/products` · PATCH/DELETE `/admin/products/:id` | مشرف | المنيو |
| GET/POST | `/admin/categories` · PATCH/DELETE `/admin/categories/:id` | مشرف | الأقسام |
| GET/POST | `/admin/branches` · PATCH/DELETE `/admin/branches/:id` | مشرف | الفروع |
| PATCH | `/admin/settings` | مشرف | إعدادات الموقع |

## البيانات

`js/seed-data.js` هو المصدر الوحيد: `settings`, `promise`, `categories`, `products`,
`branches`, `reviews`, `users`, `orders`. الموقع الثابت والباكند بيقروا منه، فالشكل واحد في الوضعين.

## النشر

الموقع ثابت بالكامل: ارفع المستوى الأول من الريبو على GitHub Pages (فيه `.nojekyll`).
الصور من Unsplash، والخطوط مستضافة محلياً في `fonts/` (Lalezar + Almarai + Bebas Neue).

---

تصميم وتطوير [Omar Abdelaziz](https://github.com/OmarAbdElAziz2)
