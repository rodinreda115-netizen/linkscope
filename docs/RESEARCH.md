# LinkScope — وثيقة البحث

**اليوم الأول من تحدي الـ 5 أيام · Software Development Team**

| البند | التفاصيل |
| --- | --- |
| المشروع | LinkScope — منصة إدارة وتحليل ومراقبة الروابط |
| الستاك المتفق عليه | Next.js (App Router) + Prisma + PostgreSQL (Neon) + Vercel |
| نطاق الوثيقة | البحث عن المنافسين + طريقة استخراج بيانات الروابط + قياس النقرات + فحص الروابط الميتة + مخاطر الأمان |
| تاريخ الكتابة | 14 ديسمبر 2026 |
| قاعدة المصادر | كل رقم أو سلوك في الوثيقة دي متأكد منه من صفحة حقيقية، ولينك المصدر مكتوب جنبه وفي قائمة المصادر في الآخر |

> **قاعدة الوثيقة:** كل نقطة لوحدها. مفيش ادعاء من غير مصدر. والأرقام اللي بتتغير (زي أسعار المنافسين) مكتوبة بتاريخ الرصد، لأنها بتتغير.

---

## 1. المنافسون

### 1.1 جدول المقارنة السريع

| المنصة | نوعها | اللي بتعمله كويس | الحد اللي بيوقفك | المصدر |
| --- | --- | --- | --- | --- |
| Bitly | SaaS تجاري | شورت لينك + QR + تحليلات + دومين مخصص | الخطة المجانية 5 روابط شهريًا، وبيانات النقر محدودة بالمدة حسب الخطة | [bitly.com](https://bitly.com/pages/pricing/) |
| Dub.co | مفتوح المصدر + SaaS | شورت لينك + attribution + تحليلات لحظية | التحليلات المتقدمة و الـ Analytics API على خطط مدفوعة (Pro وما فوق) | [github.com/dubinc/dub](https://github.com/dubinc/dub) · [dub.co](https://dub.co/docs/concepts/analytics/introduction) |
| Rebrandly | SaaS تجاري | دومين مخصص لكل لينك + تعديل الوجهة بعد المشاركة + تحليلات | الحدود الشهرية للروابط و QR وتعديلات الوجهة مربوطة بالخطة | [rebrandly.com](https://www.rebrandly.com/pricing) |
| Short.io | SaaS تجاري | دومين مخصص + clickstream (status code, method, referrer, user agent) لكل نقرة | حماية بكلمة سر / انتهاء صلاحية / cloaking على خطة Pro | [short.io](https://short.io/pricing) · [الـ features](https://short.io/features) |
| Linkwarden | مفتوح المصدر، self-hosted | حفظ نسخة من الصفحة (screenshot + PDF) ضد اختفاء المحتوى | مش أداة شورت لينك ولا تحليلات نقرات | [github.com/linkwarden](https://github.com/linkwarden/linkwarden) |

### 1.2 Bitly

**اللي بتعمله:** أقوى اسم في السوق. بتقدم شورت لينك، QR codes، صفحات هبوط صغيرة، ودومين مخصص، وتحليلات نقرات.

**الحدود الفعلية (من صفحة الأسعار، رصد 14 ديسمبر 2026):**

- الخطة المجانية: 5 روابط شهريًا، 2 QR شهريًا، 3 "custom back-halves" شهريًا، والنقرات غير محدودة.
- Core بـ 10 دولار شهريًا (دفع سنوي): 100 رابط شهريًا، و**30 يوم بس** من بيانات النقر والمسح.
- Growth بـ 29 دولار شهريًا: 500 رابط، و**4 شهور** بيانات.
- Premium بـ 199 دولار شهريًا: 3,000 رابط، و**سنة** بيانات.
- ميزات الفرق (أعضاء متعددين، صلاحيات، SSO، API عالي الحجم) على Enterprise بسعر مخصص.

**الاستنتاج:** البيانات القديمة نفسها هي المنتج. كل ما تحب ترجع لتاريخ أطول، تدفع أكتر. ده قرار تجاري واضح ومش عيب، بس بيفتح فراغ لمين عايز يحتفظ بكل الأحداث عنده.

> **ليه؟** بنذكر الأسعار بتاريخ الرصد ومكتوب "رصد 14 ديسمبر 2026"؟ لأن صفحات الأسعار بتتغير، ولو حد سأل "إنت جبت الرقم ده منين؟" يكون عندنا إجابة بتاريخ، مش رقم طاير.

### 1.3 Dub.co

**اللي بتعمله:** منصة attribution — مش بس شورت لينك، لكن ربط النقرة بالتحويل (conversion) وبرامج الـ affiliate. مشروع مفتوح المصدر على GitHub.

**حقائق مفيدة لينا:**

- الريبو مكتوب فيه إنها بتشغّل 250 مليون+ نقرة و12 مليون+ لينك شهريًا.
- الستاك بتاعها: **Next.js + Prisma + Upstash (Redis) + Tinybird (analytics) + PlanetScale + NextAuth + Vercel**. ده أهم سطر في البحث كله: نفس الستاك اللي إحنا ماشيين عليه (Next.js + Prisma + Postgres) هو ستاك منصة بتشتغل بملايين النقرات، فاختيارنا مش اختيار "طالب".
- الـ Analytics API متاح من خطة Pro، والـ real-time events stream من خطة Business.

> **ليه؟** Dub هي أفضل مرجع معماري عندنا: نفس الفكرة، مفتوحة المصدر، وبنشوف منها إزاي فصلوا التحليلات التقيلة (Tinybird) عن قاعدة البيانات الأساسية. إحنا مش محتاجين Tinybird في 5 أيام، بس نعرف إن الحد ده موجود وليه.

### 1.4 Rebrandly

**اللي بتعمله:** التركيز على "branded links" — دومينك انت، مش دومين المنصة.

**الحدود (من صفحة الأسعار):**

- أرخص خطة مدفوعة حوالي 11 دولار شهريًا (حوالي 8 دولار بالدفع السنوي): 250 رابط شهريًا، 250 QR، دومينين مخصصين، و10 تعديلات وجهة شهريًا.
- خطة الفرق: 1,500 رابط، 3 دومينات، 50 لينك محمي بكلمة سر.
- خطة الـ scaling: 3,500 رابط، 10 دومينات.
- من صفحة الهبوط: تحليلات على مستوى المدينة، تعديل اللينك بعد المشاركة، وتوجيه حسب الموقع أو الجهاز.

**الاستنتاج:** تعديل الوجهة بعد المشاركة ميزة أساسية عندهم، وعدد التعديلات محدود بالخطة. أي نظام شورت لينك محترم لازم يخلي الوجهة قابلة للتغيير مع الحفاظ على نفس اللينك.

> **ليه؟** أخدنا من Rebrandly فكرة إن الـ slug والـ destination حاجتين منفصلين في التصميم: `Link.slug` ثابت، و`Link.destinationUrl` بيتغير. لو دمجناهم في حقل واحد، ميزة تعديل الوجهة مش هتشتغل أصلًا.

### 1.5 Short.io

**اللي بتعمله:** شورت لينك على دومينك، مع تفاصيل تقنية لكل نقرة.

**الحدود (من صفحة الأسعار):**

- الخطة المجانية: دومين مخصص ×5، 1,000 لينك إجمالي، 50,000 نقرة متتبعة شهريًا.
- Hobby بـ 5 دولار: 2,500 لينك، 100,000 نقرة شهريًا.
- Pro بـ 18 دولار: حماية بكلمة سر، انتهاء صلاحية، cloaking، حد للنقرات.
- Team بـ 48 دولار: استهداف على مستوى المدينة/المنطقة، deep links، SLA 99.9%.

**أهم حاجة في صفحة الميزات:** الـ clickstream بيوري لكل نقرة: **status code، method، referrer، user agent**. ده معناه إنهم بيسجلوا الـ method نفسه — يعني بيفرقوا بين GET وHEAD، وده بالظبط اللي إحنا محتاجينه عشان منعدّش طلبات الـ preview كأنها زيارات بشر.

> **ليه؟** خدنا من Short.io إننا نسجل `method` و`isBot` و`referrerHost` مع كل نقرة، بدل ما نخزّن "عدد" مجرد. العدد لوحده مش قابل للدفاع عنه في المناقشة، لكن الحدث الخام قابل.

### 1.6 Linkwarden

**اللي بتعمله:** مدير bookmarks مفتوح المصدر (AGPL v3) — بيحفظ نسخة من الصفحة كـ screenshot و PDF لأن "الصفحات بتختفي" (Link Rot).

**الفرق عننا:** مش أداة شورت لينك، ومفيش عنده تحليلات نقرات على مستوى اللينك بنفس الشكل. بس هو أقرب حل لمشكلة "اللينك مات أو اتغير".

> **ليه؟** Linkwarden بيأكد إن "حالة اللينك" مشكلة حقيقية عند ناس بتشتغل، مش فكرة من دماغنا. إحنا هنحلها بالمراقبة (فحص دوري + تاريخ) مش بالأرشفة، لأن الأرشفة مساحة تخزين كبيرة ومش في نطاق 5 أيام.

### 1.7 الفراغ اللي LinkScope بيغطيه

نقطة مهمة قبل أي كلام: **LinkScope مش هيتفوق على Bitly في 5 أيام، ومحاولة ادعاء ده هتتكسر في المناقشة.** الفراغ الحقيقي اللي بيغطيه المشروع أربع حاجات، وكلها قابلة للدفاع:

1. **بيانات النقر بدون سقف زمني.** عند Bitly الـ 30 يوم هي خطة الـ 10 دولار، وسنة كاملة على 199 دولار. LinkScope بيخزّن الحدث الخام في Postgres عنده، فالتاريخ كله متاح بنفس التكلفة، والتجميع بيحصل وقت العرض لا وقت التسجيل.
2. **حالة اللينك كمواطن أول في الداتا موديل.** عندنا `health` و`lastCheckedAt` و`lastStatusCode` على جدول الروابط، وجدول `health_checks` بتاريخ كامل لكل فحص. ده بيخلي "اللينك ده باظ إمتى؟" سؤال ليه إجابة، مش مجرد لون أحمر.
3. **فحص أمان للوجهة قبل التحويل.** لينك شورت من دومين محترم هو أداة تصيّد مثالية، لأن الضحية بتشوف الدومين الموثوق مش الوجهة. عندنا مكان محدد في المسار (`/r/[slug]`) نقدر نوقف فيه وندي تحذير، ونتحقق من الوجهة ضد قوائم Google قبل ما نحوّل.
4. **واجهة عربية RTL من الأول.** ولا واحد من الخمسة عنده واجهة عربية. ده مش ميزة تقنية ضخمة، بس هو الفرق اللي بيبان للمستخدم في أول 10 ثواني، وبيبان في التقييم.

---

## 2. إزاي بنستخرج بيانات الرابط فعلًا

السؤال: المستخدم بيلزق `https://example.com/article`، إحنا عايزين عنوان وصورة ووصف من غير ما نطلب منه يكتبهم.

### 2.1 الترتيب اللي بنمشي بيه (pipeline)

1. تحقق من الشكل: `new URL()`، والبروتوكول لازم `http` أو `https`، وممنوع `javascript:` و`data:` و`file:`.
2. تحقق من الأمان (SSRF): حل الـ DNS، وارفض أي IP داخلي (القسم 5).
3. طلب `GET` بحد أقصى للجسم، وبـ timeout، وبـ User-Agent معرّف بنفسه.
4. اقرأ أول جزء من الـ HTML (مش الصفحة كلها) واستخرج الوسوم.
5. جرّب بالترتيب: Open Graph ← Twitter Card ← oEmbed ← HTML عادي (`<title>` و`meta description` وfavicon) ← اسم الدومين لوحده.
6. خزّن النتيجة مع `metadataFetchedAt`، ولو فشل خزّن الفشل نفسه عشان ميحاولش كل مرة.

### 2.2 Open Graph — المصدر الأول

حسب المواصفة الرسمية على [ogp.me](https://ogp.me/)، فيه **أربع خصائص مطلوبة** لأي صفحة عايزة تتحول لـ "graph object":

- `og:title` — عنوان الصفحة كما يظهر.
- `og:type` — نوع الكائن (زي `article` أو `website`).
- `og:image` — لينك الصورة الممثلة للصفحة.
- `og:url` — اللينك الأساسي (canonical).

وفي خصائص اختيارية مفيدة لينا: `og:description`، و`og:site_name`، و`og:image:width` / `og:image:height` / `og:image:type` (المواصفة بتسميها structured properties للصورة).

**حاجة عملية:** `og:image` ممكن يكون مسار نسبي (`/img/cover.png`)، فلازم نعمل `new URL(ogImage, finalUrl)` مش نستخدمه زي ما هو.

### 2.3 oEmbed — لما الصفحة بتعلن عن نفسها

[oEmbed](https://oembed.com/) مش بديل لـ Open Graph، هو طريقة تانية: الموقع بيعلن عن endpoint بيرجّع JSON ببيانات المحتوى.

- الاكتشاف بيحصل من وسم في الـ HTML: `<link rel="alternate" type="application/json+oembed" href="...">`.
- الطلب نفسه `GET` بباراميتر `url`، ومعاه اختياري `maxwidth` و`format`.

**إمتى يفيدنا؟** مع مواقع الفيديو والمحتوى المضمّن (YouTube, Vimeo, Flickr) اللي بترجّع بيانات أنضف من الـ OG. إحنا هنعمله كخطوة تانية بعد الـ OG، مش قبله.

### 2.4 الـ fallback (لما مفيش أي حاجة)

ترتيب صريح ومكتوب في الكود:

1. `og:title` ← وإلا `<title>`.
2. `og:description` ← وإلا `<meta name="description">`.
3. `og:image` ← وإلا `twitter:image` ← وإلا `link[rel="icon"]` (favicon).
4. لو كله فاضي: اعرض اسم الدومين، وسيب الحقول فاضية. **مهم:** الحقول الفاضية تفضل `null`، مش نص فاضي — عشان الواجهة تفرق بين "مفيش بيانات" و"بيانات فاضية".

### 2.5 الهوية والحدود اللي بنحترمها

- **User-Agent معرّف بنفسه.** [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309.html) (بروتوكول robots) بيقول إن الـ product token لازم يكون جزء من الـ User-Agent، وإن سلسلة التعريف "يفضّل" توصف غرض الزاحف. فبنبعت حاجة زي: `LinkScopeBot/0.1 (+https://<domain>/bot)` — اسم واضح ولينك فيه شرح. مش بنتنكر في شكل متصفح.
- **نقرأ أقل قدر ممكن.** Slack بيعمل ده بالظبط في الـ unfurling: بيستخدم `Range` headers عشان يجيب أقل جزء ممكن من الصفحة ويستخرج الميتا. ([api.slack.com/robots](https://api.slack.com/robots)) إحنا نعمل نفس الحاجة: `Range: bytes=0-131071` (128 كيلوبايت) ولو السيرفر رفض الـ Range نقرأ أول 128 كيلو ونقطع الاتصال.
- **نوع المحتوى.** نكمل بس لو `Content-Type` فيه `text/html` أو `application/xhtml+xml`. أي `application/pdf` أو صورة أو فيديو: منقراهوش، ناخد اسم الملف كعنوان وخلاص.
- **robots.txt.** RFC 9309 بيعرّف المجموعات (`user-agent` + `allow`/`disallow`) وطريقة المطابقة. إحنا بنحترمه لما نزور نفس الدومين كتير (زي الفحص الدوري)، لكن صفحة واحدة طلبها المستخدم بنفسه زي ما المتصفح بيفتحها.
- **الكاش.** Slack بيقول إنه بيكاش الـ unfurl حوالي 30 دقيقة على مستوى الخدمة كلها. إحنا بنكاش أطول (7 أيام) مع زر "تحديث البيانات" يدوي، لأن الهدف مش preview لحظي، الهدف بيانات مستقرة.

### 2.6 الحدود الرقمية اللي هنمشي بيها

| البند | القيمة | السبب |
| --- | --- | --- |
| Connect timeout | 3 ثواني | دومين مش بيرد = مفيش فايدة نستنى |
| Total timeout | 8 ثواني | أقصى وقت معقول لصفحة ميتا |
| أقصى حجم نقرأه | 128 كيلوبايت | كل وسوم الميتا في `<head>` |
| أقصى redirects نتبعها | 3 | حماية من حلقات التحويل |
| الكاش | 7 أيام | الميتا بتتغير ببطء |

> **ليه؟** كل رقم من دول مكتوب صريح؟ لأن "من غير حدود" معناه إن مستخدم واحد يقدر يعلّق السيرفر بلينك بيرد ببطء. وفي المناقشة، السؤال "إيه أسوأ حاجة ممكن تحصل لو حد ضاف لينك لسيرفر بطيء؟" له إجابة في الكود، مش "مفكرناش".

---

## 3. إزاي بنقيس النقرات صح

### 3.1 المسار: التحويل بيعدي علينا، مش على العميل

الشورت لينك `linkscope.app/r/abc123` بيتحل في Route Handler على السيرفر (`app/r/[slug]/route.ts`). الترتيب:

1. ابحث عن اللينك بالـ `slug` (فهرس unique، فالبحث O(log n)).
2. تحقق: `isActive`؟ `expiresAt` لسه في المستقبل؟ محمي بكلمة سر؟ الوجهة آمنة؟
3. سجّل حدث النقرة في قاعدة البيانات.
4. رجّع `307` مع `Location: <destination>` و`Cache-Control: no-store`.

### 3.2 ليه التسجيل سيرفر-سايد قبل الرد؟

- **لأن النقرة اللي وصلتنا هي الحقيقة.** لو سجلناها من المتصفح بعد التحويل، أي حد بيمنع السكربتات (ad blocker، وضع صارم في المتصفح) بيضيع من الإحصائية، ومنعرفش كمان إنه جه أصلًا.
- **مفيش نقطة فشل زيادة.** لو التسجيل من العميل، بقى عندنا احتمالين للفشل: التحويل يفشل، أو التحويل ينجح والتسجيل يفشل. سيرفر-سايد = معاملة واحدة.
- **الـ prefetch مش هيعدّي علينا.** الـ prefetch بتاع المتصفح أو إطار العمل بيطلب صفحات داخلية؛ اللينك الخارجي بيتفتح كـ `<a>` عادي، فمفيش طلبات وهمية على `/r/`.

### 3.3 إيه الكود الصح للتحويل؟

- `301` (دائم) غلط هنا: المتصفح بيكاشه، فتغيير الوجهة بعد كده مش هيوصل للمستخدم، وإحنا ميزة "تعديل الوجهة" أساسية عندنا.
- `302` شغال، بس دلالته "المسار ممكن يتغير مع الميثود".
- `307` الأصح: [MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/307) بتقول إن الطلب بيتكرر بنفس الميثود والجسم على العنوان الجديد. للـ GET مفيش فرق عملي، بس الدلالة أوضح ومش بتتحول لـ GET لو حصل POST بالغلط.
- و`Cache-Control: no-store` عشان كل نقرة تتحسب، ومفيش كاش وسيط يخبّيها.

> **ليه؟** سؤال متوقع في المناقشة: "ليه مش 301؟" الإجابة: لأن 301 بيتكاش في المتصفح، ومستخدم رجع لنفس اللينك مش هيعدّي على السيرفر تاني، فالنقرة مش هتتسجل، وتعديل الوجهة مش هيوصله. ده مثال واضح إن قرار الـ status code مش شكليات.

### 3.4 البوتات والـ HEAD — أهم نقطة في القسم ده

أي لينك بيتشارك بيتفتح بواسطة حاجات كتير مش بشر:

- **unfurling في الشات.** Slack مثلًا بيبعت `Slackbot-LinkExpanding` يجيب الميتا ([api.slack.com/robots](https://api.slack.com/robots)). واتساب وتيليجرام وديسكورد وفيسبوك وبعض برامج البريد بتعمل نفس الحاجة.
- **فحص أمان البريد.** أنظمة زي Microsoft Safe Links وProofpoint بتفتح كل لينك في الإيميل قبل المستخدم. دي أصعب حالة، لأن الـ User-Agent ممكن يبان زي متصفح عادي.
- **ماسحات الـ QR والمتصفحات.** بعض المتصفحات بتعمل preflight أو HEAD قبل الـ GET.

**الخطة:**

1. **الـ method:** نسجل `HEAD` في الجدول لكن بـ `isBot = true` وسبب `"HEAD request"`، ومش بنحسبها في العدّاد.
2. **الـ User-Agent:** قائمة أنماط صريحة (`bot`, `crawler`, `spider`, `preview`, `slackbot`, `facebookexternalhit`, `whatsapp`, `telegrambot`, `discordbot`, `linkedinbot`, `twitterbot`, `headlesschrome`).
3. **مش بنحذف الصف.** بنخزنه بـ `isBot = true`. السبب: لو غلطنا في التصنيف، البيانات موجودة ونقدر نعيد التصنيف. الحذف مش قابل للتراجع.
4. **الفلاتر بتتحسب في العرض:** كل استعلامات التحليلات فيها `WHERE isBot = false`.

النقطة الأخيرة مهمة، وفيها دليل من بره: Plausible بيفلتر البوتات والـ crawlers وreferrer spam تلقائيًا من غير أي إعداد ([plausible.io/docs/excluding](https://plausible.io/docs/excluding)). يعني الفلترة دي مش رفاهية، هي جزء من أي تحليلات بتتحسب صح.

### 3.5 التكرار (dedupe)

- دبل كليك، أو المستخدم رجع للصفحة بسرعة، أو المتصفح عمل retry: كل دول بيبقوا حدثين مش حدث.
- القاعدة: لو فيه صف بنفس `linkId` + `ipHash` + `uaHash` خلال **30 ثانية**، منكتبش صف جديد.
- التنفيذ: استعلام على الفهرس `(linkId, ipHash, clickedAt)` — عشان كده الفهرس ده موجود في السكيما.
- ليه 30 ثانية ومش ساعة؟ لأن نفس الشخص ممكن يفتح نفس اللينك مرتين في نص ساعة بشكل مشروع، وإحنا عايزين نحسبهم.

### 3.6 اللي **مش** ممكن نقيسه (ولازم نقوله بصراحة)

1. **لينك الوجهة اللي اتنسخ وعُدّل.** لو حد خد الـ destination وشاركه، ده مش هيمر علينا.
2. **اللي بيحصل بعد التحويل.** قرأ؟ اشترى؟ سجل؟ ده محتاج سكربت بيشتغل على موقع الوجهة، وهو مش بتاعنا. يعني إحنا بنقيس "نقرة حصلت"، مش "تحويل حصل".
3. **تحويلات الـ affiliate** محتاجة باراميترات على الوجهة وتكامل مع كل متجر، بره النطاق.
4. **الزيارات اللي منعها البوت اللي شبه البشر** (ماسحات البريد الأمنية) مش هنعرف نفرقها بدقة 100%. بنقللها، مش بنلغيها.

> **ليه؟** بنكتب حدودنا بإيدينا في التسليم؟ لأن ده بيفرق بين "طالب عنده وثيقة" و"طالب فاهم نظام". واللي هيقيّم بيسأل "الرقم ده معناه إيه بالظبط؟" — الإجابة الجاهزة: معناه نقرة وصلت لسيرفرنا من غير علامة بوت، مش زيارة بشر مؤكدة.

### 3.7 الخصوصية

- مفيش تخزين IP خام. بنخزّن `sha256(ip + salt يومي)` في `ipHash`. كفاية للـ dedupe، ومش كفاية لتحديد شخص.
- الـ salt بيتغير كل يوم، فالربط بين أيام مختلفة مستحيل.
- ده قرار أخلاقي وعملي في نفس الوقت: لو الداتا اتسربت، مفيش عناوين IP فيها.

---

## 4. كشف الروابط الميتة

### 4.1 HEAD الأول، GET لو اضطرينا

[MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/HEAD) بتوصف `HEAD` كطلب بياخد الهيدرز بس من غير جسم، وإنه "safe" و"idempotent" و"cacheable". ده أرخص فحص ممكن: مش بنزّل صفحة، بس بنعرف الحالة.

**لكن** فيه سيرفرات بترفض `HEAD` (بترجّع 405 أو 403 أو 501). في الحالة دي:

1. جرّب `GET` مع `Range: bytes=0-2047` (أول 2 كيلو بس).
2. لو السيرفر تجاهل الـ Range، اقرأ أول قطعة واقطع الاتصال.
3. سجّل `method = GET` في `health_checks` عشان نعرف إن الفحص كان تقيل.

### 4.2 تصنيف الأكواد

[MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status) بتقسّم الأكواد 5 فئات: 1xx معلوماتي، 2xx نجاح، 3xx تحويل، 4xx خطأ من العميل، 5xx خطأ من السيرفر.

| الحالة | التصنيف عندنا | القرار |
| --- | --- | --- |
| 200–299 | `OK` | اللينك شغال |
| 300–399 | `REDIRECTED` | نتبع لحد 3 تحويلات، ونسجل `finalUrl`. لو النهاية 2xx يبقى شغال بس متحوّل |
| 401 / 403 | `BLOCKED` | الصفحة موجودة بس محمية — مش ميتة |
| 404 / 410 | `BROKEN` | ميت فعلًا |
| 429 | `UNKNOWN` + إعادة محاولة | ده "استنى"، مش "مات" |
| 400 / 405 / 451 | `BROKEN` أو `BLOCKED` حسب الحالة | 451 = محجوب قانونيًا، نسجله `BLOCKED` |
| 500–599 | `BROKEN` بعد محاولتين | ممكن يكون عطل مؤقت، فبنسيب تاريخ الفحص يوضح |
| Timeout / DNS فشل | `BROKEN` بعد محاولتين | مفيش استجابة خالص |

**قاعدة مهمة:** الفحص بيكتب صف في `health_checks` **كل مرة**، ويحدّث `links.health` و`lastStatusCode` و`lastCheckedAt`. يعني عندنا الحالة الحالية + تاريخها.

> **ليه؟** ليه مش بنعتبر 403 "ميت"؟ لأن كتير من المواقع بتمنع السكربتات (Cloudflare مثلًا) وبترجّع 403 للإنسان العادي اللي بيفتح من متصفح. لو حكمنا إن اللينك ميت، هنبلّغ المستخدم غلط، وده أسوأ من إننا نقول "مش متأكدين".

### 4.3 الجدولة والـ rate limiting

- **مش وقت عرض الصفحة.** فحص على 20 لينك وقت فتح الداشبورد = صفحة بتقف 20 ثانية.
- **Cron job** على Vercel كل ساعة، بياخد الروابط اللي `lastCheckedAt` أقدم من 24 ساعة، دفعات 20، وبحد أقصى اتصالين لكل دومين.
- الترتيب ده بيستخدم الفهرس `(health, lastCheckedAt)` الموجود في السكيما، فمفيش full scan.
- **حماية من الإفراط:** [OWASP API4:2023](https://owasp.org/API-Security/editions/2023/en/0xa4-unrestricted-resource-consumption/) بيحط "Unrestricted Resource Consumption" كخطر رقم 4 في الـ API Top 10، وتوصيته: rate limiting + execution timeouts + حد أقصى لحجم البيانات. ده بالحرف اللي بنعمله: timeout 8 ثواني، حد 2 اتصال/دومين، وحد أقصى للفحوصات في الدورة.

### 4.4 ليه الفحص مكلّف ولازم يتحسب

لو كل فحص = 3 محاولات × 8 ثواني، ولينك واحد بيرد ببطء، فدورة واحدة ممكن تستهلك دقايق. عشان كده:

- المحاولات: 2 كحد أقصى (مش 5).
- الـ backoff: 2 ثانية بين المحاولتين.
- الروابط اللي فشلت 3 دورات متتالية بتتنقل لحالة "باظ نهائي" ومش بتتفحص تاني إلا يدوي، عشان منضربش سيرفر ميت كل ساعة.

---

## 5. أمان جلب روابط المستخدمين

ده أخطر جزء في المشروع كله، لأن الفكرة نفسها هي "السيرفر بتاعنا يفتح أي لينك يقوله المستخدم". وده تعريف SSRF.

### 5.1 SSRF — إيه المشكلة بالظبط

المستخدم بيدخل `http://169.254.169.254/latest/meta-data/` بدل موقع عادي. السيرفر بتاعنا هو اللي بيعمل الطلب، فالطلب ده جاي **من جوه** الشبكة، مش من بره. النتيجة: بيانات اعتماد السحابة، أو خدمات داخلية مش متاحة للعامة.

توصيات [OWASP SSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html) اللي بنمشي عليها:

1. **Allowlist هو الأفضل** لما الأهداف معروفة. إحنا أهدافنا مش معروفة (أي لينك في الدنيا)، فبنروح للحل التاني.
2. **Deny-list للنطاقات الخاصة** + تحقق من كل IP بيحله الدومين (A + AAAA)، مش IPv4 بس.
3. **اقفل التحويلات في الـ HTTP client**، أو أعد التحقق من كل خطوة تحويل. الـ cheat sheet بتقول صريح: عطّل متابعة الـ redirect عشان منسمحش بتجاوز التحقق.
4. **ابنِ الطلب بنفسك** من القيم اللي اتحققت، ومتنسخش باقي مكونات لينك المستخدم.
5. **Deny-lists بتتلف، فالأفضل allow-list** — بس في حالتنا، الدفاع الأساسي هو التحقق من الـ IP وقت الاتصال.

### 5.2 النطاقات الداخلية اللي بنرفضها

| النطاق | ليه |
| --- | --- |
| `127.0.0.0/8`, `::1` | loopback — السيرفر نفسه |
| `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` | شبكات داخلية خاصة |
| `169.254.0.0/16` | link-local — فيه خدمة ميتا بيانات السحابة |
| `100.64.0.0/10` | CGNAT |
| `0.0.0.0/8`, `224.0.0.0/4`, `240.0.0.0/4` | غير صالح/متعدد البث/محجوز |
| `fc00::/7`, `fe80::/10` | IPv6 خاص و link-local |

**التنفيذ:** بعد حل الـ DNS، كل IP بيتقارن بالقائمة دي. لو أي IP واحد منهم داخلي → الطلب بيترفض، حتى لو الدومين نفسه شكله بريء.

### 5.3 DNS rebinding — الخطر اللي الناس بتنساه

السيناريو: المهاجم بيعمل دومين بيرد بـ IP عام أول مرة (عشان يعدي التحقق)، وبعد كده بيغير الـ DNS يرد بـ `127.0.0.1` في الطلب الفعلي. التحقق حصل على نتيجة، والاتصال حصل على نتيجة تانية.

حل OWASP (بنقتبس المعنى): التحقق من الـ IP وقت **الاتصال** نفسه، وربط الاتصال بالـ IP اللي اتحقق منه، مع الحفاظ على اسم المضيف في `Host` و SNI عشان الشهادة تفضل صح. **التحقق من الـ DNS لوحده مش كفاية.**

عمليًا في Node: نحل الدومين، نتحقق، وبعدين نعمل الاتصال بالـ IP المثبّت مع `lookup` مخصص أو agent بيعمل pin، ونفس السياسة بتتطبق على أي محاولة إعادة أو fallback.

### 5.4 Open redirect

عندنا `/r/[slug]` — ده حرفيًا open redirect لو اتنفذ غلط. توصية [OWASP Unvalidated Redirects](https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html): **متخليش الـ URL نفسه هو المدخل**، خلي المستخدم يدخل اسم قصير أو ID، والسيرفر بيربطه بوجهة كاملة.

ده بالظبط تصميمنا: المستخدم بيدخل الـ slug، والسيرفر بيجيب `destinationUrl` من قاعدة البيانات. يعني الوجهة مش جاية من الـ request.

**لكن** لسه فيه ثغرة لو الوجهة نفسها اتخزنت من غير تحقق، أو اتغيرت لبروتوكول خطر:

- البروتوكول المسموح: `http` و`https` بس. ممنوع `javascript:`, `data:`, `file:`, `ftp:`.
- ممنوع `userinfo` في الـ URL (`https://trusted.com@evil.com`).
- التحقق بيتم في مكان واحد (`validateDestination()`)، وبيتنادى عليه في الإضافة والتعديل وفي `/r/` كمان (دفاع في العمق).

### 5.5 المحتوى الخبيث

- لينك شورت من دومين محترم هو أداة تصيّد مثالية، لأن الضحية بتشوف الدومين بتاعك مش الوجهة.
- **Google Safe Browsing** (v4) بيتحقق من الروابط ضد قوائم جوجل للمواقع غير الآمنة ([developers.google.com/safe-browsing/v4](https://developers.google.com/safe-browsing/v4)). حاجتين لازم نقولهم: الـ v4 **متوقف (deprecated)**، والاستخدام التجاري بيحتاج **Web Risk API**. يعني لو المشروع اتحول لمنتج، بننقل.
- الخطة: التحقق عند الإضافة، وإعادة التحقق كل 24 ساعة في نفس دورة الفحص. اللينك المعلَّم بيظهر في الداشبورد بعلامة، و`/r/` بيعرض صفحة تحذير بدل ما يحوّل مباشرة.
- بلاغات المستخدمين (`Report` model) هي خط الدفاع التاني: لينك مش في قوائم جوجل لكنه ضار، بيتبلّغ ويتحول `BLOCKED` بمراجعة الأدمن.

### 5.6 جدول المخاطر والتخفيف

| الخطر | إزاي بيحصل | التخفيف في LinkScope |
| --- | --- | --- |
| SSRF | المستخدم بيدخل IP داخلي | رفض النطاقات الخاصة + تحقق من كل IP (v4 وv6) |
| DNS rebinding | الدومين بيغير رده بعد التحقق | ربط الاتصال بالـ IP المتحقق منه + منع التحويلات |
| قناة تسريب | استخدام رد الخطأ لمعرفة إن IP شغال | رد خطأ موحّد "تعذر جلب بيانات الصفحة" |
| Open redirect | وجهة غير محققة | بروتوكول محدود + تحقق مركزي + عرض تحذير |
| تصيّد بلينك شورت | وجهة خبيثة | Safe Browsing/Web Risk + بلاغات + مراجعة أدمن |
| إفراط في الموارد | فحص 10,000 لينك | timeouts + حد أقصى + rate limit (OWASP API4) |
| تخمين كلمة السر | محاولات لوجين متكررة | rate limit على `/api/auth/*` + سجل تدقيق |
| سرقة الجلسة | كوكي مسروق | كوكي `httpOnly` + `secure` + `sameSite=lax` + تخزين hash فقط |
| تصعيد صلاحيات | تعديل ID في الطلب | كل استعلام بيتفلتر بـ `ownerId` من الجلسة، مش من الـ request |

> **ليه؟** بنكتب الجدول ده كامل في التسليم؟ لأن قسم الأمان هو أسهل حاجة تتكسر في المناقشة. سؤال زي "لو أنا ضفت لينك لـ localhost إيه اللي يحصل؟" لازم يكون له إجابة في وثيقة، وفي كود، مش في دماغنا.

---

## 6. من البحث للتصميم — القرارات اللي طلعت من القسم ده

| # | اللي البحث قاله | القرار في التصميم |
| --- | --- | --- |
| 1 | Bitly بيحدد مدة الاحتفاظ بالبيانات بالخطة | نخزّن الحدث الخام دايمًا، والتجميع وقت العرض (`date_trunc`) |
| 2 | Dub نفس الستاك (Next.js + Prisma) بملايين النقرات | نكمل على نفس الستاك، ومش محتاجين Tinybird في النسخة الأولى |
| 3 | Rebrandly بيفصل الوجهة عن اللينك | `slug` ثابت + `destinationUrl` متغير |
| 4 | Short.io بيسجل method وreferrer وUA لكل نقرة | `clicks` فيه `isBot` و`botReason` و`referrerHost` و`uaHash` |
| 5 | Linkwarden بيحل اختفاء الصفحات بالأرشفة | نحلها بالمراقبة: `health_checks` بتاريخ + `health` على اللينك |
| 6 | ogp.me: 4 خصائص OG مطلوبة | جدول `links` فيه `title` و`description` و`imageUrl` و`faviconUrl` |
| 7 | oEmbed: اكتشاف بـ `<link rel=alternate>` | خطوة ثانية بعد الـ OG، مش بديل |
| 8 | Slack بيقرأ جزء صغير بالـ Range | حد 128 كيلوبايت + `Range` header |
| 9 | RFC 9309: UA معرّف بنفسه | `LinkScopeBot/0.1 (+url)` |
| 10 | MDN: HEAD آمن ورخيص، وممكن يترفض | HEAD أولًا، GET + Range كـ fallback |
| 11 | OWASP: التحقق من الـ IP وقت الاتصال | IP pinning + منع التحويلات |
| 12 | OWASP: الوجهة مربوطة بـ ID مش URL | `/r/[slug]` + `validateDestination()` |
| 13 | Prisma 7: الـ URL اتنقل لـ `prisma.config.ts` | ملف config + driver adapter |
| 14 | Neon: اتصال pooled للتشغيل وdirect للـ migrations | `DATABASE_URL` و`DIRECT_URL` منفصلين |

---

## 7. المصادر

كل مصدر هنا اتفتح واتقرأ في 14 ديسمبر 2026. الأرقام دي مرقّمة بنفس ترتيب الإشارة ليها في الوثيقة.

### المنافسون

| # | المصدر | الرابط |
| --- | --- | --- |
| 1 | Bitly — صفحة الأسعار | [bitly.com/pages/pricing](https://bitly.com/pages/pricing/) |
| 2 | Bitly — الصفحة الرئيسية (الخطة المجانية) | [bitly.com](https://bitly.com/) |
| 3 | Dub — المستودع والستاك التقني | [github.com/dubinc/dub](https://github.com/dubinc/dub) |
| 4 | Dub — التحليلات | [dub.co/analytics](https://dub.co/analytics) |
| 5 | Dub — Analytics API | [dub.co/docs/concepts/analytics/introduction](https://dub.co/docs/concepts/analytics/introduction) |
| 6 | Rebrandly — الأسعار | [www.rebrandly.com/pricing](https://www.rebrandly.com/pricing) |
| 7 | Rebrandly — صفحة الشورت لينك | [www.rebrandly.com/lp/link-shortener](https://www.rebrandly.com/lp/link-shortener) |
| 8 | Short.io — الأسعار | [short.io/pricing](https://short.io/pricing) |
| 9 | Short.io — الميزات (clickstream) | [short.io/features](https://short.io/features) |
| 10 | Linkwarden — المستودع | [github.com/linkwarden/linkwarden](https://github.com/linkwarden/linkwarden) |

### الميتا والاستخراج

| # | المصدر | الرابط |
| --- | --- | --- |
| 11 | Open Graph protocol | [ogp.me](https://ogp.me/) |
| 12 | oEmbed specification | [oembed.com](https://oembed.com/) |
| 13 | Slack Robots (unfurling و Range headers) | [api.slack.com/robots](https://api.slack.com/robots) |
| 14 | RFC 9309 — Robots Exclusion Protocol | [www.rfc-editor.org/rfc/rfc9309.html](https://www.rfc-editor.org/rfc/rfc9309.html) |

### القياس والفحص

| # | المصدر | الرابط |
| --- | --- | --- |
| 15 | MDN — HEAD method | [developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/HEAD](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/HEAD) |
| 16 | MDN — HTTP response status codes | [developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status) |
| 17 | MDN — 307 Temporary Redirect | [developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/307](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/307) |
| 18 | Plausible — فلترة البوتات | [plausible.io/docs/excluding](https://plausible.io/docs/excluding) |
| 19 | OWASP API4:2023 — Unrestricted Resource Consumption | [owasp.org/API-Security/editions/2023/en/0xa4-unrestricted-resource-consumption](https://owasp.org/API-Security/editions/2023/en/0xa4-unrestricted-resource-consumption/) |

### الأمان

| # | المصدر | الرابط |
| --- | --- | --- |
| 20 | OWASP — SSRF Prevention Cheat Sheet | [cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html) |
| 21 | OWASP — Unvalidated Redirects and Forwards | [cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html](https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html) |
| 22 | Google Safe Browsing APIs (v4) | [developers.google.com/safe-browsing/v4](https://developers.google.com/safe-browsing/v4) |

### الستاك

| # | المصدر | الرابط |
| --- | --- | --- |
| 23 | Next.js — Route Handlers | [nextjs.org/docs/app/getting-started/route-handlers](https://nextjs.org/docs/app/getting-started/route-handlers) |
| 24 | Next.js — proxy.js | [nextjs.org/docs/app/api-reference/file-conventions/proxy](https://nextjs.org/docs/app/api-reference/file-conventions/proxy) |
| 25 | Next.js — Authentication guide | [nextjs.org/docs/app/guides/authentication](https://nextjs.org/docs/app/guides/authentication) |
| 26 | Prisma — Schema overview (v7) | [www.prisma.io/docs/orm/prisma-schema/overview](https://www.prisma.io/docs/orm/prisma-schema/overview) |
| 27 | Prisma — Upgrade to ORM 7 | [www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7](https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7) |
| 28 | Prisma — Config API | [www.prisma.io/docs/orm/reference/prisma-config-reference](https://www.prisma.io/docs/orm/reference/prisma-config-reference) |
| 29 | Prisma — Indexes | [www.prisma.io/docs/orm/prisma-schema/data-model/indexes](https://www.prisma.io/docs/orm/prisma-schema/data-model/indexes) |
| 30 | Prisma — Referential actions | [www.prisma.io/docs/orm/prisma-schema/data-model/relations/referential-actions](https://www.prisma.io/docs/orm/prisma-schema/data-model/relations/referential-actions) |
| 31 | Neon — Connect from Prisma | [neon.com/docs/guides/prisma](https://neon.com/docs/guides/prisma) |
| 32 | Vercel — Node.js runtime for Functions | [vercel.com/docs/functions/runtimes/node-js](https://vercel.com/docs/functions/runtimes/node-js) |
| 33 | qrcode (npm) | [www.npmjs.com/package/qrcode](https://www.npmjs.com/package/qrcode) |

