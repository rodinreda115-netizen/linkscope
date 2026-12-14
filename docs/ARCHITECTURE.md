# LinkScope — الأركيتكتشر

**اليوم الأول · Software Development Team · 14 ديسمبر 2026**

الستاك مثبّت ومش محل نقاش: **Next.js (App Router) + Prisma + PostgreSQL على Neon + نشر على Vercel**. الوثيقة دي بتشرح إزاي الحاجات دي بتتركب مع بعض، وليه كل قرار اتاخد، وإيه المسار اللي بيمشي فيه كل طلب من أول ما المستخدم يدوس لآخر ما البيانات تتكتب.

---

## 1. الستاك — كل طبقة ووظيفتها

| الطبقة | الاختيار | الإصدار | وظيفتها |
| --- | --- | --- | --- |
| الواجهة | Next.js App Router + Server Components | Next.js 16 | صفحات بتترندر على السيرفر، وRTL عربي |
| الـ API | Route Handlers (`app/api/**/route.ts`) | نفس الإصدار | نقاط JSON + مسار التحويل `/r/[slug]` |
| الوصول للداتا | Prisma Client + `@prisma/adapter-pg` | Prisma 7 | استعلامات type-safe + migrations |
| قاعدة البيانات | PostgreSQL | Neon (serverless) | تخزين العلاقات + أحداث النقرات |
| الاستضافة | Vercel | — | نشر Next.js + Cron للفحص الدوري |
| الجلسات | كوكي `httpOnly` + صف `Session` في الداتا | — | جلسات قابلة للإبطال |
| QR | مكتبة `qrcode` | 1.5.x | توليد QR من لينك الشورت |

**ملاحظة إصدار مهمة:** Prisma 7 محتاج Node.js 22.12 أو أحدث حسب دليل Neon الرسمي للربط بين Prisma وNeon ([neon.com/docs/guides/prisma](https://neon.com/docs/guides/prisma)). Vercel بيشغّل Node.js حديث، فمفيش مشكلة، بس لو حد شغّل المشروع محليًا على Node قديم هيفشل.

---

## 2. الرسم العام

```
+-------------------------------------------------------+
| Browser / Phone / QR scanner                          |
+-------------------------------------------------------+
                            | HTTPS
                            v
+-------------------------------------------------------+
| Vercel  (Next.js app)                                 |
|                                                       |
| proxy.ts --> cookie check, redirect /login            |
|   |                                                   |
|   +--> Server Components  (dashboard)                 |
|   +--> Route Handlers     /api/**                     |
|   +--> Redirect route     /r/[slug]                   |
+-------------------------------------------------------+
                            | Prisma + adapter-pg (pooled)
                            v
+-------------------------------------------------------+
| Neon Postgres  (pooled connection)                    |
|                                                       |
| users / sessions / links / collections                |
| clicks / health_checks / reports / audit              |
+-------------------------------------------------------+
                            ^
                            | direct connection (migrations)
+-------------------------------------------------------+
| Vercel Cron --> /api/cron/health                      |
| batch 20 - 2 per domain - 8s timeout                  |
+-------------------------------------------------------+
```


**الطبقات باختصار:**

1. **الواجهة** — Server Components بتقرأ من Prisma مباشرة، مفيش `fetch` لدالة داخلية.
2. **الـ API** — Route Handlers للعمليات اللي محتاجة JSON (إضافة لينك، تعديل، حذف، تحليلات).
3. **منطق العمل** — `src/lib/services/*` — التحقق، الـ SSRF guard، جلب الميتا، تسجيل النقرة.
4. **الداتا** — Prisma + Postgres. مفيش منطق عمل في الـ route handler أكتر من "اقرأ الطلب، نادي الخدمة، رجّع الرد".
5. **المهام الخلفية** — Cron بيضرب route محمي بـ `CRON_SECRET`، بيشتغل على دفعات.

---

## 3. مسارات الطلبات (خمسة مسارات، خطوة بخطوة)

### 3.1 تسجيل حساب جديد — `POST /api/auth/signup`

| # | الخطوة | الملف |
| --- | --- | --- |
| 1 | تحقق من الشكل: إيميل صحيح، كلمة سر ≥ 8 حروف | `lib/validators/auth.ts` |
| 2 | تحقق من التكرار على `users.email` (unique) | `lib/services/auth.ts` |
| 3 | `bcrypt.hash(password, 12)` | نفس الملف |
| 4 | `prisma.user.create` + `auditLog(USER_SIGNUP)` في transaction واحد | `lib/services/auth.ts` |
| 5 | أنشئ `Session`: توكن عشوائي 32 بايت، خزّن `sha256(token)` بس | `lib/services/session.ts` |
| 6 | اضبط الكوكي: `httpOnly`, `secure`, `sameSite=lax`, `maxAge=30d` | `lib/services/session.ts` |
| 7 | رجّع `201` + المستخدم بدون `passwordHash` | route handler |

**نقطة مهمة:** التوكن الخام بيمشي في الكوكي بس. الداتا فيها الـ hash. لو الداتا اتسربت، مفيش جلسات قابلة للاستخدام.

### 3.2 إضافة لينك — `POST /api/links`

| # | الخطوة | التفصيل |
| --- | --- | --- |
| 1 | تحقق من الجلسة | `getCurrentUser()` — بيقرأ الكوكي، يبحث بـ `tokenHash`، يتأكد `expiresAt` |
| 2 | تحقق من الشكل | `new URL()` + بروتوكول `http`/`https` بس |
| 3 | **SSRF guard** | حل DNS → رفض IP داخلي → IP pinning (القسم 5 في وثيقة البحث) |
| 4 | جلب الميتا | OG ← Twitter ← oEmbed ← HTML، بحد 128KB و8 ثواني |
| 5 | توليد slug | 7 حروف base62، وإعادة المحاولة عند التصادم (unique constraint) |
| 6 | كتابة | `prisma.link.create` + `auditLog(LINK_CREATED)` |
| 7 | رد | `201` باللينك الكامل + الشورت + QR data URL |

**ليه الخطوات بالترتيب ده؟** لأن فحص الأمان قبل جلب الميتا، والجلب قبل الكتابة. لو جلبنا الميتا وبعدين رفضنا الطلب، يبقى عملنا طلب شبكة لعنوان داخلي — يعني الثغرة اتنفذت بالفعل.

### 3.3 التحويل العام — `GET /r/[slug]`

| # | الخطوة | ملاحظة |
| --- | --- | --- |
| 1 | بحث بالـ slug | فهرس unique → O(log n) |
| 2 | فحص `isActive` و`expiresAt` | غير كده `410 Gone` |
| 3 | فحص كلمة السر | لو محمي: صفحة إدخال، مش تحويل |
| 4 | فحص `health = BLOCKED` | صفحة تحذير، مش تحويل |
| 5 | تصنيف الزائر | method + UA → `isBot` / `botReason` |
| 6 | dedupe | نفس `linkId`+`ipHash`+`uaHash` خلال 30 ثانية → متكتبش |
| 7 | كتابة النقرة | `prisma.click.create` + `link.clickCount++` في transaction |
| 8 | الرد | `307` + `Location` + `Cache-Control: no-store` |

**ترتيب مهم:** الكتابة قبل الرد. لو ردينا الأول، والكتابة فشلت، النقرة ضاعت ومفيش أثر.

### 3.4 فحص الصحة — `GET /api/health`

نقطة تشغيل، مش نقطة أعمال:

- بترجع `200` مع `{ status: "ok", db: "up", version: "<commit>", time: "<iso>" }`.
- بتعمل `SELECT 1` على الداتا للتأكد إن الاتصال شغال، مش بس إن السيرفر صاحي.
- لو الداتا وقعت: `503` مع `db: "down"`.
- مش بترجع أي بيانات حساسة: مفيش أسماء جداول، مفيش نسخ الداتا، مفيش متغيرات بيئة.
- Vercel والـ uptime monitors بيضربوها كل دقيقة.

### 3.5 تجميع التحليلات — `GET /api/analytics/[linkId]`

| # | الخطوة |
| --- | --- |
| 1 | تحقق من الجلسة + إن `link.ownerId === session.userId` |
| 2 | اقرأ المدى الزمني من الكويري (`from`, `to`) بحد أقصى 365 يوم |
| 3 | استعلام واحد مجمّع على `clicks` مع `isBot = false` |
| 4 | كاش الرد 60 ثانية في الذاكرة (اختياري، مش ضروري في النسخة الأولى) |

```sql
-- النقرات اليومية للينك واحد
SELECT date_trunc('day', "clickedAt") AS day, count(*) AS clicks
FROM clicks
WHERE "linkId" = $1
  AND "isBot" = false
  AND "clickedAt" >= $2
GROUP BY 1
ORDER BY 1;
```

الفهرس `(linkId, clickedAt DESC)` بيخدم `WHERE linkId = ... AND clickedAt >= ...`، والتجميع بيحصل على صفوف قليلة نسبيًا بعد الفلترة.

**ليه مش `COUNT(*)` لكل صفحة؟** لأن الداشبورد بيعرض 20 لينك، و20 استعلام تجميع على جدول ملايين الصفوف = صفحة بطيئة. عشان كده `links.clickCount` مخزّن كعدّاد جاهز للعرض، والتفاصيل بتيجي من `clicks` بس لما المستخدم يفتح لينك.

---

## 4. القرارات — وليه كل واحد فيهم

### 4.1 Route Handlers في App Router، مش باك إند منفصل

**القرار:** كل الـ API جوه نفس مشروع Next.js في `app/api/**/route.ts`.

**ليه؟**

- **مستند رسمي:** Next.js بتقول إن الـ Route Handlers متاحة جوه مجلد `app` وهي البديل المباشر لـ API Routes القديمة، وبتدعم `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`, `OPTIONS`، وأي method تانية بترجع `405` ([nextjs.org/docs/app/getting-started/route-handlers](https://nextjs.org/docs/app/getting-started/route-handlers)).
- **مفيش CORS ولا توكن بين طبقتين.** الواجهة والـ API على نفس الأصل.
- **الأسرار بتفضل على السيرفر.** `DATABASE_URL` مش بيوصل للمتصفح، لأن الكود بيشتغل على السيرفر.
- **نشر واحد.** Vercel بيبني المشروع كوحدة واحدة؛ مفيش خدمتين يتزامنوا.
- **حدود لازم نعترف بيها:** مفيش فصل في الـ scaling (لو الـ API اتخنق، الواجهة بتتخنق معاه)، وفيه ارتباط بالمزوّد، والمهام الطويلة (زي فحص 500 لينك) مش مكانها route handler — مكانها cron.

> **ليه؟** "ليه مش NestJS أو Express لوحده؟" — لأن السؤال الحقيقي مش "إيه أقوى؟" بل "إيه أقل حاجة تغطي المتطلبات بأقل مخاطرة في 5 أيام؟" خدمتين = نشرين، إعداد CORS، ومصادقة بين الاتنين، وكل ده مخاطرة من غير أي فايدة على منتج بحجم ده.

### 4.2 Prisma، مش SQL خام ولا ORM تاني

**القرار:** Prisma 7 مع `@prisma/adapter-pg`، وسكيما واحدة هي مصدر الحقيقة.

**ليه؟**

- **الأنواع بتتولد من السكيما.** لو غيّرت اسم عمود، التغيير بيبان كخطأ TypeScript قبل التشغيل، مش وقت الـ runtime.
- **الـ migrations جزء من الـ CLI.** `prisma migrate dev` بيولّد ملف migration قابل للمراجعة في الـ Git، وده بيدّي "مراحل تطوير حقيقية" في الكوميتات.
- **العلاقات والـ cascades معرّفة في السكيما** مش مكتوبة بالإيد في كل استعلام. Prisma بتدعم `Cascade`, `Restrict`, `SetNull`, `NoAction` لكل علاقة ([prisma.io/docs/orm/prisma-schema/data-model/relations/referential-actions](https://www.prisma.io/docs/orm/prisma-schema/data-model/relations/referential-actions)).
- **الفهارس معرّفة في نفس المكان** بـ `@@index` و`@@unique` و`sort` ([prisma.io/docs/orm/prisma-schema/data-model/indexes](https://www.prisma.io/docs/orm/prisma-schema/data-model/indexes))، فالمراجعة بتشوف الأداء في نفس الملف.
- **دليل على الجدية:** Dub — منصة مفتوحة المصدر بتشغّل 250 مليون نقرة شهريًا — ستاكها Next.js + Prisma ([github.com/dubinc/dub](https://github.com/dubinc/dub)).

**حاجات لازم نقولها بصراحة:**

- Prisma مش أسرع من SQL مكتوب بالإيد في الاستعلامات المعقدة. حلنا: استعلامات التحليلات التقيلة تتكتب بـ `$queryRaw` لما نحتاج.
- الـ N+1 خطر حقيقي. حلنا: `include` أو `select` صريح، وممنوع استعلام جوه loop.
- Prisma 7 نقل الـ URL من السكيما لـ `prisma.config.ts`، وده تغيير الناس مش متعوّدة عليه ([prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7](https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7)).

> **ليه؟** "ليه مش Drizzle؟" — Drizzle أخف وأقرب لـ SQL، وده اختيار محترم. بس Prisma أسهل في الشرح، والـ schema.prisma هو نفسه الـ ERD، والمراجعة بتشوف كل حاجة في ملف واحد. في تحدي 5 أيام، الوضوح أهم من آخر 10% أداء.

### 4.3 تحويل سيرفر-سايد على `/r/[slug]`، مش redirect من المتصفح

**القرار:** الشورت لينك بيتحل في route handler على السيرفر ويرجّع `307`.

**ليه؟**

1. **بيشتغل مع أي عميل.** `curl`، ماسح QR، معاينة لينك في واتساب، متصفح بلا JavaScript — كلهم بياخدوا `Location` من السيرفر. التحويل من المتصفح بيفشل مع كل دول.
2. **مفيش وميض.** الصفحة مش بتتحمّل وبعدين تقرر تحوّل.
3. **التسجيل قبل الخروج.** النقرة بتتكتب والسيرفر لسه بيتكلم مع المستخدم.
4. **مفيش تعارض مع مانع الإعلانات.** مانع الإعلانات بيمنع سكربتات التحويل، مش رد HTTP.
5. **التحكم في الحالة.** لينك متوقف أو محمي أو معلَّم كخطر = صفحة بدل تحويل، من غير أي كود على العميل.

> **ليه؟** "لو عملنا التحويل بـ `useEffect` + `window.location` إيه المشكلة؟" — ثلاث مشاكل: ماسح الـ QR بيفتح الرابط ومش بيشغّل JS بالشكل المتوقع، ولينك الواتساب بيتبني من الـ meta بتاعة صفحة الشورت مش الوجهة، وأي مانع سكربتات بيكسر العدّاد.

### 4.4 حماية الـ Routes: `proxy.ts` للراحة، والتحقق الحقيقي في طبقة الداتا

**القرار:** ملف `proxy.ts` في الجذر بيحوّل غير المسجلين لـ `/login`، لكن كل صفحة/دالة بتعيد التحقق بنفسها.

**ليه؟**

- Next.js وثّقت إن ملف `middleware` بقى اسمه `proxy` وإنه بيشتغل قبل ما الطلب يكتمل، وبيقدر يعمل rewrite أو redirect، وبيتحكم فيه عن طريق `matcher` ([nextjs.org/docs/app/api-reference/file-conventions/proxy](https://nextjs.org/docs/app/api-reference/file-conventions/proxy)).
- **والتحذير الأهم في نفس الصفحة:** أي تغيير في `matcher` أو نقل Server Function لمسار تاني ممكن يشيل تغطية الـ proxy من غير ما حد ياخد باله، والتوصية إن التحقق من المصادقة والصلاحيات يتم **جوه** كل Server Function مش الاعتماد على الـ proxy لوحده.
- فالـ proxy وظيفته تجربة المستخدم (متشوفش داشبورد فاضي وتترمي لصفحة لوجين)، والتحقق الحقيقي في `getCurrentUser()` جوه طبقة الداتا: كل استعلام بيتفلتر بـ `ownerId` من الجلسة.

> **ليه؟** "الـ middleware لوحده مش كفاية؟" — مش كفاية، وده مكتوب في دوكس Next.js نفسها. الاعتماد عليه لوحده = لو حد ضاف route جديد ونسي الـ matcher، الصفحة بقت مفتوحة.

### 4.5 Neon: اتصالين، مش اتصال واحد

**القرار:** `DATABASE_URL` (pooled، فيه `-pooler` في اسم المضيف) للتشغيل، و`DIRECT_URL` (direct) للـ migrations.

**ليه؟**

- دليل Neon بيقول إن التطبيق بيستخدم الـ pooled connection، والـ Prisma CLI بيستخدم الـ direct connection للـ migrations، وإن `neon link` بيسحب `DATABASE_URL` و`DATABASE_URL_UNPOOLED` في نفس الملف ([neon.com/docs/guides/prisma](https://neon.com/docs/guides/prisma)).
- السبب: الـ pooler (PgBouncer) بيوفّر اتصالات لدوال serverless اللي بتفتح وتقفل بسرعة، لكن الـ migrations محتاجة جلسة حقيقية (advisory locks, DDL).
- Prisma 7 كمان بقى **يحتاج driver adapter** (`@prisma/adapter-pg` للـ Postgres) — مش اختياري ([upgrade guide](https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7)).

> **ليه؟** "ليه مش نستخدم الـ direct في كل حاجة؟" — لأن كل دالة serverless بتفتح اتصال، والحد الأقصى للاتصالات في Neon بيخلص بسرعة، والموقع بيقع بـ "too many connections". الـ pooler موجود عشان ده بالظبط.

### 4.6 النشر: Vercel + Neon، والمهام الخلفية بالـ Cron

- الواجهة والـ API على Vercel Functions بـ Node.js runtime ([vercel.com/docs/functions/runtimes/node-js](https://vercel.com/docs/functions/runtimes/node-js)).
- الفحص الدوري مش جدولة داخلية في التطبيق: `vercel.json` فيه cron بيضرب `/api/cron/health` كل ساعة، والـ route بيتحقق من `Authorization: Bearer $CRON_SECRET` قبل أي شغل.
- كل دورة بتاخد دفعة محدودة (20 لينك) عشان تخلص في حدود وقت الدالة، والباقي في الدورة اللي بعدها. لو الأعداد كبرت، الحل المعروف هو طابور (queue) — بنسجله كـ "توسّع مستقبلي"، مش نبنيه في 5 أيام.

---

## 5. هيكل المجلدات

```
linkscope/
+-- prisma/
|   +-- schema.prisma          # single source of truth for the data model
|   +-- migrations/
+-- prisma.config.ts           # CLI connection (Prisma 7)
+-- proxy.ts                   # route protection
+-- vercel.json                # cron schedule
+-- src/
|   +-- app/
|   |   +-- (auth)/login|register|forgot-password/
|   |   +-- (app)/dashboard|links|collections|analytics|settings/
|   |   +-- admin/
|   |   +-- r/[slug]/route.ts  # the redirect
|   |   +-- api/
|   |       +-- auth/{signup,login,logout,forgot-password,reset-password}/
|   |       +-- links/[id]/route.ts
|   |       +-- analytics/[linkId]/route.ts
|   |       +-- health/route.ts
|   |       +-- cron/health/route.ts
|   +-- lib/
|   |   +-- db.ts              # PrismaClient + adapter
|   |   +-- auth.ts            # getCurrentUser, requireUser, requireAdmin
|   |   +-- services/          # links, clicks, metadata, health, analytics
|   |   +-- security/          # ssrf-guard, validate-destination, rate-limit
|   |   +-- validators/        # zod schemas
|   +-- components/
|   +-- generated/prisma/      # generated client (gitignored)
```
| المسار | وظيفته |
| --- | --- |
| `prisma/` | السكيما والـ migrations — مصدر الحقيقة الوحيد للداتا |
| `prisma.config.ts` | اتصال الـ CLI (Prisma 7 شال الاتصال من السكيما) |
| `proxy.ts` | حماية المسارات: تحويل غير المسجلين قبل تحميل الصفحة |
| `app/r/[slug]/route.ts` | مسار التحويل — بيتكتب فيه النقرة قبل الـ 307 |
| `app/api/**` | كل نقاط JSON (روابط، تحليلات، صحة، cron) |
| `lib/security/` | SSRF guard + تحقق الوجهة + rate limit — مكان واحد للأمان |
| `lib/services/` | منطق العمل، والـ route handler بيبقى رفيع |
| `generated/prisma/` | العميل المولّد — مش بيدخل الـ Git |


---

## 6. التشغيل والأمان

**متغيرات البيئة المطلوبة:**

| المتغير | الاستخدام |
| --- | --- |
| `DATABASE_URL` | اتصال pooled للتطبيق |
| `DIRECT_URL` | اتصال direct للـ migrations |
| `SESSION_SECRET` | توقيع/ديريفيشن كوكي الجلسة |
| `IP_HASH_SALT` | توزيع الـ IP (بيتدوّر يوميًا) |
| `CRON_SECRET` | حماية مسار الـ cron |
| `SAFE_BROWSING_API_KEY` | فحص الوجهات (اختياري في اليوم الأول) |

**قواعد ثابتة في الكود:**

- كل استعلام على بيانات مستخدم بيتفلتر بـ `ownerId` من الجلسة — ممنوع `findUnique({ id })` لوحده على جدول مملوك.
- أي عملية كتابة بتسجل في `audit_logs` بنفس الـ transaction.
- ردود الخطأ موحّدة: `{ error: { code, message } }`، ومفيش تفاصيل داخلية للمستخدم.
- كل الطلبات الخارجية بتعدي على `ssrf-guard` — مفيش `fetch(userUrl)` في أي مكان تاني.

---

## 7. عشرة أسئلة متوقعة في المناقشة، وإجابة كل واحد في سطر

| # | السؤال | الإجابة في سطر |
| --- | --- | --- |
| 1 | ليه Next.js مش باك إند منفصل؟ | Route Handlers جوه App Router بتدعم كل الميثودز وترجّع 405 لغير المدعوم، وبتشيل CORS ونشر خدمتين من غير أي فايدة على منتج بحجم ده. |
| 2 | ليه Prisma مش SQL خام؟ | الأنواع بتتولد من السكيما، والـ migrations والفهارس والـ cascades كلهم في ملف واحد قابل للمراجعة في الـ Git. |
| 3 | إزاي بتتأكد إن السكيما صح؟ | `npx prisma validate` بيعدي على Prisma 7.10.1، والسكيما فيها 12 موديل و7 enums. |
| 4 | ليه التحويل سيرفر-سايد؟ | عشان يشتغل مع curl وماسح QR ومعاينة واتساب، والتسجيل يحصل قبل ما المتصفح يسيب السيرفر. |
| 5 | ليه 307 مش 301؟ | 301 بيتكاش في المتصفح، فتعديل الوجهة مش هيوصل، والنقرة التانية مش هتتسجل. |
| 6 | إزاي بتمنع البوتات من تلويث الأرقام؟ | `isBot` + `botReason` مع كل نقرة، و`HEAD` مش بيتحسب، والفلترة في كل استعلام تحليلات. |
| 7 | إيه أخطر ثغرة في المشروع؟ | SSRF: السيرفر بيفتح لينك المستخدم. الحل: رفض النطاقات الخاصة + IP pinning + منع التحويلات. |
| 8 | إزاي بتتعامل مع لينك ميت؟ | فحص دوري بـ HEAD ثم GET+Range، تصنيف 2xx/3xx/4xx/5xx، وصف في `health_checks` كل مرة. |
| 9 | إزاي التحليلات بتفضل سريعة مع ملايين النقرات؟ | فهرس `(linkId, clickedAt DESC)`، وعدّاد `clickCount` جاهز للعرض، والتجميع بـ `date_trunc` على مدى محدد. |
| 10 | إيه اللي مش موجود في النسخة دي؟ | أرشفة صفحات زي Linkwarden، تحويلات affiliate، وطابور للمهام الطويلة — كلها مسجّلة كتوسّع مستقبلي مش كعيب مخفي. |

---

## 8. خطة الخمس أيام

| اليوم | التسليم | معيار "خلصت" |
| --- | --- | --- |
| 1 | البحث + الأركيتكتشر + السكيما | الوثيقة دي + `schema.prisma` بيعدي `prisma validate` |
| 2 | هيكل الواجهات + إعداد المشروع + الـ Auth | تسجيل ودخول وخروج شغالين على داتا حقيقية، والمسارات محمية |
| 3 | إدارة الروابط + الشورت لينك + الـ APIs | إضافة/تعديل/حذف/بحث + `/r/[slug]` بيسجل نقرة |
| 4 | التحليلات + فحص الصحة + QR + الأدمن | داشبورد بأرقام حقيقية، فحص دوري شغال، لوحة أدمن |
| 5 | مراجعة + نشر + توثيق + ديمو | الموقع لايف على Vercel، README كامل، فيديو ديمو قصير |

**قاعدة الكوميتات:** كوميت واحد على الأقل كل يوم عمل، برسالة بتقول "إيه" و"ليه"، ومفيش كوميت واحد اسمه "final". تاريخ الريبو لازم يبدأ من النهاردة.
