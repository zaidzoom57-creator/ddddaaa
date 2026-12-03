# تشغيل "ذرة الوزن" أونلاين مع تحليل الصور وتسجيل Google

سبب رسالة "الميزة غير متاحة": تحليل الصور يحتاج **خدمة وسيطة** تحمل مفتاح الذكاء الاصطناعي. جهّزناها كدالة Netlify داخل المشروع (`netlify/functions/analyze.js`)، وما عليك إلا نشرها.

## الخطوة 1: مفتاح الذكاء الاصطناعي
1. ادخل console.anthropic.com وسجّل، وأضف رصيدًا (Billing).
2. من API Keys أنشئ مفتاحًا وانسخه. (لا تضعه في أي ملف ولا ترسله لأحد.)

## الخطوة 2: انشر المشروع على Netlify (مجاني)
1. ادخل app.netlify.com وسجّل بحساب GitHub.
2. **Add new site > Import an existing project > GitHub** واختر مستودعك (`dar`).
3. اترك الإعدادات كما هي (يقرأها من `netlify.toml`) واضغط **Deploy**.
4. من **Site configuration > Environment variables** أضف:
   - `ANTHROPIC_API_KEY` = المفتاح من الخطوة 1
   - `FIREBASE_API_KEY` = (اختياري، بعد الخطوة 3) نفس apiKey الخاص بـ Firebase. يجعل تحليل الصور متاحًا لمن سجّل الدخول بـ Google فقط، فيحميك من استهلاك رصيدك من الغرباء.
5. من **Deploys > Trigger deploy > Deploy site** لتُحمَّل المتغيرات.
6. افتح رابط موقعك (مثل `https://xxxx.netlify.app`) وجرّب الكاميرا.

## الخطوة 3: تسجيل الدخول بـ Google
1. console.firebase.google.com: أنشئ مشروعًا، ثم Authentication > Sign-in method > فعّل **Google**.
2. Authentication > Settings > **Authorized domains** > أضف دومين موقعك على Netlify.
3. Firestore Database > Create database، ثم Rules والصق `firestore.rules`.
4. Project settings > Your apps > Web، وانسخ القيم إلى `FIREBASE` داخل `www/config.js`، واحفظ التعديل على GitHub (يعيد Netlify النشر تلقائيًا).
5. ارجع للخطوة 2 رقم 4 وأضف `FIREBASE_API_KEY`.

يظهر بعدها زر "دخول بحساب Google" في أعلى التطبيق.

## الخطوة 4: تطبيق الأندرويد (APK)
في `www/config.js` غيّر `API_URL` إلى الرابط الكامل:
`"https://xxxx.netlify.app/.netlify/functions/analyze"`
ثم أعد تشغيل بناء الـ APK من Actions وثبّت النسخة الجديدة.

## ملاحظات
- كل تحليل صورة يكلّف جزءًا صغيرًا جدًا من الرصيد. اشتراط تسجيل الدخول وحدّ الطلبات في الدالة يقللان سوء الاستخدام.
- ما زال بإمكان المستخدم إضافة الوجبة يدويًا بدون إنترنت.
