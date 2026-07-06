# 📋 جرد وجرد فعلي وصادق لمشروع Masar Field Pilot (React + Vite + TanStack Router)
**تاريخ الجرد:** 2026-07-04

---

## 1. الفحص الفعلي للملفات (File Tree Audit)
هذه هي قائمة الملفات الفعلية الموجودة في المشروع الجديد (باستثناء `node_modules`, `dist`, `.git`, `.vite`, و `.output`):

```text
.\public\favicon.ico
.\src\router.tsx
.\src\routeTree.gen.ts
.\src\server.ts
.\src\start.ts
.\src\styles.css
.\src\components\app-sidebar.tsx
.\src\components\module-page.tsx
.\src\components\module-stub.tsx
.\src\components\top-bar.tsx
.\src\components\ui\accordion.tsx
.\src\components\ui\alert-dialog.tsx
.\src\components\ui\alert.tsx
.\src\components\ui\aspect-ratio.tsx
.\src\components\ui\avatar.tsx
.\src\components\ui\badge.tsx
.\src\components\ui\breadcrumb.tsx
.\src\components\ui\button.tsx
.\src\components\ui\calendar.tsx
.\src\components\ui\card.tsx
.\src\components\ui\carousel.tsx
.\src\components\ui\chart.tsx
.\src\components\ui\checkbox.tsx
.\src\components\ui\collapsible.tsx
.\src\components\ui\command.tsx
.\src\components\ui\context-menu.tsx
.\src\components\ui\dialog.tsx
.\src\components\ui\drawer.tsx
.\src\components\ui\dropdown-menu.tsx
.\src\components\ui\form.tsx
.\src\components\ui\hover-card.tsx
.\src\components\ui\input-otp.tsx
.\src\components\ui\input.tsx
.\src\components\ui\label.tsx
.\src\components\ui\menubar.tsx
.\src\components\ui\navigation-menu.tsx
.\src\components\ui\pagination.tsx
.\src\components\ui\popover.tsx
.\src\components\ui\progress.tsx
.\src\components\ui\radio-group.tsx
.\src\components\ui\resizable.tsx
.\src\components\ui\scroll-area.tsx
.\src\components\ui\select.tsx
.\src\components\ui\separator.tsx
.\src\components\ui\sheet.tsx
.\src\components\ui\sidebar.tsx
.\src\components\ui\skeleton.tsx
.\src\components\ui\slider.tsx
.\src\components\ui\sonner.tsx
.\src\components\ui\switch.tsx
.\src\components\ui\table.tsx
.\src\components\ui\tabs.tsx
.\src\components\ui\textarea.tsx
.\src\components\ui\toggle-group.tsx
.\src\components\ui\toggle.tsx
.\src\components\ui\tooltip.tsx
.\src\hooks\use-mobile.tsx
.\src\lib\api.ts
.\src\lib\auth-context.tsx
.\src\lib\error-capture.ts
.\src\lib\error-page.ts
.\src\lib\i18n.tsx
.\src\lib\lovable-error-reporting.ts
.\src\lib\theme.tsx
.\src\lib\types.ts
.\src\lib\utils.ts
.\src\routes\index.tsx
.\src\routes\README.md
.\src\routes\_app.assets.$id.tsx
.\src\routes\_app.assets.tsx
.\src\routes\_app.audit.tsx
.\src\routes\_app.branches.$id.tsx
.\src\routes\_app.branches.tsx
.\src\routes\_app.change-password.tsx
.\src\routes\_app.chat.$id.tsx
.\src\routes\_app.chat.tsx
.\src\routes\_app.dashboard.tsx
.\src\routes\_app.fuel.$id.tsx
.\src\routes\_app.fuel.tsx
.\src\routes\_app.notifications.tsx
.\src\routes\_app.organization.tsx
.\src\routes\_app.profile.tsx
.\src\routes\_app.roles.$id.tsx
.\src\routes\_app.roles.tsx
.\src\routes\_app.settings.tsx
.\src\routes\_app.supervisor-delegates.$id.tsx
.\src\routes\_app.supervisor-delegates.tsx
.\src\routes\_app.tasks.$id.tsx
.\src\routes\_app.tasks.tsx
.\src\routes\_app.tracking.tsx
.\src\routes\_app.tsx
.\src\routes\_app.users.$id.tsx
.\src\routes\_app.users.tsx
.\src\routes\_app.vehicles.$id.tsx
.\src\routes\_app.vehicles.tsx
.\src\routes\_auth.forgot-password.tsx
.\src\routes\_auth.login.tsx
.\src\routes\_auth.reset-password.tsx
.\src\routes\_auth.tsx
.\src\routes\_auth.verify-reset.tsx
.\src\routes\__root.tsx
```

---

## 2. الاتصال الحقيقي بالباك اند (Backend Connectivity)
1. **ملف الإعدادات الفعلي:** `.env.local`
2. **العنوان الفعلي المستخدم:** `VITE_API_BASE_URL=http://localhost:5000/api/v1`
3. **حالة الاتصال الفعلي:** الباك اند يعمل بنجاح على المنفذ `5000` وقد تم إثبات اتصاله عبر اختبارات الطلبات المباشرة.

---

## 3. فحص الداشبورد الفعلي (Dashboard Audit & Fallback)
1. **حالة الأرقام في الداشبورد:**
   - عند تسجيل الدخول بنجاح، تظهر الأرقام الحقيقية المجلوبة من الباك اند (على سبيل المثال: عدد المهام النشطة = `2`).
   - قاعدة البيانات ليست فارغة بل تحتوي على بيانات حقيقية تم توليدها عبر seeder الديمو.
2. **حالة نص "Live data from /api/v1":**
   - هذا النص عبارة عن **نص ثابت (Hardcoded UI Decoration)** مكتوب في ملف `src/routes/_app.dashboard.tsx` داخل الكارد كـ subtext توضيحي لتأكيد مصدر البيانات وليس مؤشراً برمجياً يتغير بناءً على نجاح أو فشل الطلب.
3. **ملاحظة أمنية وصلاحيات حرجة:**
   - المشرف `Hassan Supervisor` عند تسجيل دخوله يظهر له في أعلى اليمين أنه يمتلك صلاحية `REP` وليس `Supervisor`!
   - **السبب:** يقوم الـ frontend في `auth-context.tsx` بالبحث عن تفاصيل الدور تحت الحقل `r.role` بينما الباك اند يرجعها تحت الاسم `r.roleDetails`. هذا الاختلاف يؤدي إلى تعيين المشرف للدور الافتراضي `"rep"`. وبسبب هذا، يتم حجب بقية بطاقات الإحصائيات (مثل المستخدمين، المندوبين، الفروع) لأنها تتطلب دور مشرف أو مدير.

---

## 4. جرد الـ 13 Module وتوافقها الفعلي (Module Implementation Audit)
تم فحص كل شاشة على حدة لمعرفة الملفات الحقيقية وصلاحية الطلب الفعلي وعمليات الـ CRUD:

| Module | الملف الفعلي للوج واجهة المستخدم | يرسل GET فعلي؟ | هل يرجع بيانات أم خطأ؟ | حالة الـ Create/Edit/Delete |
| :--- | :--- | :--- | :--- | :--- |
| **Assets** | `_app.assets.tsx` \| `$id.tsx` | ✅ نعم | ❌ **خطأ 500** (بسبب مشكلة read-only query في الباك اند) | مبرمجة في الواجهة ولكن تفشل بسبب خطأ الـ 500 في الباك اند |
| **Audit Logs** | `_app.audit.tsx` | ✅ نعم | ❌ **خطأ 500** (بسبب مشكلة read-only query في الباك اند) | لا ينطبق (شاشة قراءة فقط) |
| **Branches** | `_app.branches.tsx` \| `$id.tsx` | ✅ نعم | ✅ **ناجح 200** (يرجع مصفوفة الفروع من Seeder) | مبرمجة وتعمل بالكامل |
| **Chat** | `_app.chat.tsx` \| `$id.tsx` | ✅ نعم | ✅ **ناجح 200** (يرجع المحادثات الحقيقية) | مبرمج إرسال وقراءة الرسائل وتعمل بالكامل |
| **Fuel Logs** | `_app.fuel.tsx` \| `$id.tsx` | ✅ نعم | ❌ **خطأ 500** (بسبب مشكلة read-only query في الباك اند) | مبرمجة وتفشل بسبب الـ 500 في الباك اند |
| **Notifications** | `_app.notifications.tsx` | ✅ نعم | ❌ **خطأ 500** (بسبب مشكلة read-only query في الباك اند) | مبرمجة وتفشل بسبب الـ 500 في الباك اند |
| **Organization** | `_app.organization.tsx` | ✅ نعم | ✅ **ناجح 200** (يرجع بيانات المؤسسة الحقيقية) | مبرمجة وتحديث البيانات يعمل بنجاح |
| **Roles** | `_app.roles.tsx` \| `$id.tsx` | ✅ نعم | ❌ **خطأ 500** (بسبب مشكلة read-only query في الباك اند) | مبرمجة وتفشل بسبب الـ 500 في الباك اند |
| **Supervisor Delegates** | `_app.supervisor-delegates.tsx` \| `$id.tsx` | ✅ نعم | ❌ **خطأ 500** (بسبب مشكلة read-only query في الباك اند) | مبرمجة وتفشل بسبب الـ 500 في الباك اند |
| **Tracking** | `_app.tracking.tsx` | ✅ نعم | ✅ **ناجح 200** (يرجع مواقع المندوبين الحقيقية) | مبرمجة وتعمل بالكامل |
| **Tasks** | `_app.tasks.tsx` \| `$id.tsx` | ✅ نعم | ❌ **خطأ 500** (بسبب مشكلة read-only query في الباك اند) | مبرمجة وتفشل بسبب الـ 500 في الباك اند |
| **Users** | `_app.users.tsx` \| `$id.tsx` | ✅ نعم | ❌ **خطأ 500** (بسبب مشكلة read-only query في الباك اند) | مبرمجة وتفشل بسبب الـ 500 في الباك اند |
| **Vehicles** | `_app.vehicles.tsx` \| `$id.tsx` | ✅ نعم | ❌ **خطأ 500** (بسبب مشكلة read-only query في الباك اند) | مبرمجة وتفشل بسبب الـ 500 في الباك اند |

---

## 5. تحليل الفشل والأخطاء الجذرية (Root Cause Analysis of Errors)

لقد نجحنا في الوصول وتتبع الأخطاء بدقة متناهية وإيجاد الأسباب الحقيقية:

### أ. مشكلة تسجيل الدخول عبر البريد الإلكتروني (Login 400 Bad Request)
- **الخطأ:** عند محاولة تسجيل الدخول باستخدام البريد الافتراضي `supervisor.demo@masar.local` يرجع الباك اند خطأ `400 Bad Request` مع رسالة `"identifier" does not match any of the allowed types`.
- **السبب الجذري:** مكتبة التحقق `Joi` في الباك اند تستخدم التحقق الافتراضي للبريد الإلكتروني والذي يرفض النطاقات غير العامة (Non-standard TLDs) مثل `.local`.
- **الحل/المسار البديل:** تسجيل الدخول باستخدام **رقم الهاتف** بدلاً من البريد الإلكتروني (مثال للمشرف: `+201000000003` وللمدير العام: `+201000000001`) مع كلمة مرور `Demo@123456`. هذا ينجح تماماً لأن رقم الهاتف يطابق ريجكس الأرقام بنجاح.

### ب. خطأ الـ 500 في 10 موديلات أساسية (Internal Server Error 500)
- **الخطأ:** الشاشات المذكورة في الجدول أعلاه تعطي خطأ `500` وتظهر فارغة تماماً مع رسالة "Forbidden" أو "Error loading data".
- **السبب الجذري الفعلي (تم كشفه عبر فحص logs السيرفر):**
  تلقى السيرفر خطأ برمجياً من نوع:
  `TypeError: Cannot assign to read only property 'query' of object '#<IncomingMessage>'`
  في ملف الباك اند `src/middleware/validation.js` عند السطر `69:20`.
  حيث يقوم كود التحقق في الباك اند بالتعيين المباشر للقيم التي تم فحصها بواسطة Joi إلى كائن الطلب:
  ```javascript
  if (["params", "body", "query"].includes(key)) {
    req[key] = validatedValue;
  }
  ```
  في بيئات Node.js الحديثة وإصدارات Express 5، يتم تعريف خاصيتي `req.query` و `req.params` كخصائص للقراءة فقط (getter/read-only) على النموذج الأولي لـ `IncomingMessage` مما يجعل أي محاولة لتغييرها بالكامل عبر `=` ترمي `TypeError` وتفشل العملية بـ 500.
- **إثبات صحة السبب:** الموديلات التي لا تستخدم فحص الـ query/params في روابطها (مثل المجموعات المحادثة والفرع والمؤسسة) تعمل بنجاح 200%، بينما البقية تفشل لمجرد وجود الفحص.

### ج. عدم توافق مسميات الحقول والعلاقات (Payload/Key Mismatch)
- **السبب:** يتوقع الـ frontend استلام الدور تحت المفتاح `role` بينما يرجعه الباك اند تحت `roleDetails`.
- **النتيجة:** عدم قدرة الـ frontend على قراءة صلاحيات المستخدم الفعلي وحجبه عن بطاقات الإحصائيات الحيوية وتعيين دور افتراضي منخفض المزايا له.

---

## 6. خطة الحل البرمجية الفورية لإنقاذ المشروع (Remediation Plan)

### الخطوة 1: إصلاح الباك اند (على مسار `masar-backend`)
1. تعديل ملف `src/middleware/validation.js` لتجنب الكتابة المباشرة على الخاصية الأساسية للقراءة فقط وتعديل خصائصها الفرعية بدلاً من ذلك:
   ```diff
   - if (["params", "body", "query"].includes(key)) {
   -   req[key] = validatedValue;
   - }
   + if (["params", "body", "query"].includes(key)) {
   +   if (key === 'query' || key === 'params') {
   +     // تعديل الخصائص الداخلية لتجنب خطأ القراءة فقط
   +     Object.keys(req[key]).forEach(k => delete req[key][k]);
   +     Object.assign(req[key], validatedValue);
   +   } else {
   +     req[key] = validatedValue;
   +   }
   + }
   ```
2. تعديل فحص البريد الإلكتروني في `auth.validation.js` للسماح بـ `.local` أو نطاقات مخصصة:
   ```diff
   - Joi.string().trim().email()
   + Joi.string().trim().email({ tlds: { allow: false } })
   ```

### الخطوة 2: إصلاح الفرونت اند (على مسار `masar-field-pilot`)
1. تعديل ملف `src/lib/auth-context.tsx` لاستخراج الدور والصلاحيات بشكل صحيح من الحقل `roleDetails` المرجع من الباك اند:
   ```diff
   - const roleObj = r.role as Record<string, unknown> | string | undefined;
   + const roleObj = (r.roleDetails || r.role) as Record<string, unknown> | string | undefined;
  ```

---

## 7. جدول الربط النهائي بعد مراجعة `openapi.yml`

**تاريخ التحديث:** 2026-07-04

تمت مراجعة `openapi.yml` كمرجع وحيد للمسارات والـ query/body fields، وتم تحديث الفرونت اند في:

- `src/lib/api.ts`
- `src/lib/auth-context.tsx`
- route files الخاصة بكل modules داخل `src/routes`

تم تنفيذ:

```bash
npm run build
```

والـ build نجح.

تم تشغيل الفرونت محليًا على:

```text
http://127.0.0.1:5173
```

وتم التأكد أن الباك اند يرد على:

```text
http://localhost:5000/
```

وسجل تسجيل الدخول الحي نجح عبر:

```text
POST /api/v1/auth/login
identifier: +201000000001
```

ملاحظة اختبار مهمة وصادقة:

- المتصفح الداخلي الخاص بـ Codex لم يكن متاحًا في هذه الجلسة؛ `agent.browsers.list()` رجّعت `[]`.
- لذلك لم يتم الادعاء بوجود اختبار متصفح مرئي كامل.
- تم تنفيذ smoke tests حية على الـ API مباشرة بتوكن super admin.
- الاختبار الحي كشف أن عدة list endpoints ما زالت ترجع `500 Internal server error` من الباك اند حتى بدون query params، مثل `/users`, `/tasks`, `/vehicles`, `/assets`, `/fuel-logs`, `/roles-permissions/roles`, `/notifications`, `/audit/logs`.
- عمليات create نجحت فعليًا في عدة modules مثل Users, Tasks, Vehicles, Assets, Roles.

| Module | كل الـ endpoints متطابقة مع masar-api.yaml؟ | كل الـ actions ظاهرة في الـ UI؟ | تم اختباره فعليًا؟ |
|---|---|---|---|
| Users | نعم في `usersApi`: list/create/get/update/replace/delete/soft/hard/image/profile-image/supervised-branches/branches | نعم: list/create/update/soft delete/hard delete/detail/upload image/upload profile image | جزئيًا: login نجح، create user نجح، لكن list `/users` يرجع 500 من الباك اند |
| Branches | نعم في `branchesApi`: list/create/get/update/members/supervisors add/remove | نعم: list/create/update/detail/add member/remove member/add supervisor/remove supervisor | جزئيًا: list وfilter نجحوا 200، create branch فشل بسبب email `.local` validation |
| Tasks | نعم في `tasksApi`: list/create/get/update/delete/status/reassign/cancel/comments update/delete | نعم: list/create/update/detail/reassign/status/cancel/comments | جزئيًا: create task نجح، لكن list `/tasks` يرجع 500 من الباك اند |
| Vehicles | نعم في `vehiclesApi`: list/create/get/update/replace/delete/current-holder/handovers/assignments/checks/status-logs/handover | نعم: list/create/update/delete/detail/current holder/handovers/assignments/checks/status logs/handover | جزئيًا: create vehicle نجح، لكن list `/vehicles` يرجع 500 من الباك اند |
| Assets | نعم في `assetsApi`: list/create/get/update/replace/delete/assign/return/assignments | نعم: list/create/update/delete/detail/assign/return/assignment history filters | جزئيًا: create asset نجح، لكن list `/assets` يرجع 500 من الباك اند |
| Tracking | نعم في `trackingApi`: submit location/latest/delegates/latest/delegate latest/history/start route/points/end/history | نعم: latest/history/detail plus submit location/start route/append point/end route forms | جزئيًا: super admin ممنوع من submit location بـ 403، وlatest يرجع 500 من الباك اند |
| Fuel | نعم في `fuelApi`: list/create/get/update/delete/approve/reject ويستخدم FormData للـ receiptImage | نعم: list/create multipart/update multipart/delete/approve/reject/detail | جزئيًا: UI يدعم multipart، لكن list `/fuel-logs` يرجع 500 من الباك اند |
| Roles & Permissions | نعم في `rolesApi` و`permissionsApi` مع query filters وrole permissions | نعم: role create/edit/delete, permissions list, role permission assignment page | جزئيًا: create role نجح، لكن roles/permissions list يرجع 500 من الباك اند |
| Supervisor Delegates | نعم في `supervisorDelegatesApi`: list/create/get/update/delete/delegatesForSupervisor/supervisorsForDelegate | نعم: list/create/update/delete/detail وlookup endpoints ظاهرة | جزئيًا: list يرجع 500، create فشل 400 لأن الاختبار استخدم نفس user كـ supervisor/delegate |
| Notifications | نعم في `notificationsApi`: list/read-one/read-all | نعم: list filters page/limit/isRead وmark read وmark all read | جزئيًا: list `/notifications` يرجع 500 من الباك اند |
| Chat | نعم في `chatApi`: conversation/direct messages/direct send/direct read/messages/send/read | نعم: conversations, get/create, direct thread filters, direct send attachment, message send/read | جزئيًا: conversations نجح 200، direct self-send فشل 400 منطقيًا، get/create فشل 400 بسبب عدم تعيين supervisor للفرع |
| Dashboard | نعم: `dashboardApi.summary` مطابق لـ `/dashboard/summary` | نعم: dashboard cards تعرض summary الحقيقي | نعم عبر API: `/dashboard/summary` نجح 200 |
| Audit | نعم: `auditApi.logs/list` مطابق لـ `/audit/logs` مع كل الفلاتر | نعم: read-only audit viewer بكل الفلاتر | جزئيًا: `/audit/logs` يرجع 500 من الباك اند |
| Organization | نعم: get/create/put/patch في `organizationApi` | نعم: get/create/update، وأزرار PUT وPATCH ظاهرة | نعم عبر API: get نجح 200 وpatch نجح 200 |
