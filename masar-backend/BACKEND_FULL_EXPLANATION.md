# Masar Backend - شرح تقني كامل

> تم إنشاء هذا الملف من قراءة فعلية للكود في `masar-backend` بتاريخ 2026-07-04.  
> المراجع داخل الملف بصيغة `path:line` هي أسطر تقريبية من النسخة الحالية.  
> ملاحظة مهمة: `BACKEND_SPEC.md` غير موجود في هذه النسخة وقت الفحص، وملف `DATABASE_AND_CONTROLLERS.md` موجود لكنه ظاهر بترميز غير سليم في الطرفية؛ لذلك المصدر الأساسي هنا هو الكود نفسه.

---

## 1. البنية العامة والـ Stack

### 1.1 Stack التشغيل

المشروع Node.js backend بنمط ES Modules لأن `package.json` يحتوي `"type": "module"` و`main` يساوي `server.js`. نقطة التشغيل الفعلية هي `server.js` في جذر المشروع، وليس `src/server.js`. ملف `src/server.js` موجود كنسخة أبسط/قديمة تعمل على port افتراضي 5050 ولا تقوم بتركيب كل الراوترات، بينما `server.js` هو الذي ينشئ HTTP server وSocket.IO ويسجل الراوترات من `src/module/bootstrap.js` (`server.js:1-110`, `src/server.js:1-29`).

### 1.2 الحزم الأساسية في `package.json`

| Package | الاستخدام الفعلي في المشروع |
|---|---|
| `express` | إطار HTTP الرئيسي. يتم إنشاء `app` في `server.js:28`، وتسجيل global middleware، ثم تركيب route modules عبر `bootstrap(app)` في `server.js:89`. |
| `cors` | Middleware عام يسمح بطلبات cross-origin. مستخدم في `server.js:80`. Socket.IO له CORS منفصل في `server.js:31-36`. |
| `helmet` | يضيف security headers عامة على Express في `server.js:82`. |
| `hpp` | يحمي من HTTP Parameter Pollution بتطبيع/منع تكرار query params في `server.js:81`. |
| `express-xss-sanitizer` | يستخدم `xss()` كـ middleware عام في `server.js:83` لتنظيف مدخلات الطلبات من XSS payloads. |
| `express-rate-limit` | يستخدم فقط في auth flows من خلال `authRateLimiter` وليس كـ rate limit عام لكل API (`src/middleware/rateLimiter.js:1-23`, `src/module/auth/auth.routes.js:36,40-42`). |
| `joi` | طبقة validation لكل params/body/query تقريبًا. wrapper موجود في `src/middleware/validation.js`. |
| `jsonwebtoken` | توقيع وفك JWT في auth/session (`src/module/auth/auth.controller.js:35-43`, `src/utils/authSession.js:27-35`). |
| `bcrypt` | تشفير كلمات المرور في model hooks ومقارنة password في login/change password (`database/models/user.model.js:164-175`, `src/module/auth/auth.controller.js:119,211`). |
| `sequelize` | ORM الرئيسي لكل models والعلاقات. يتم استيراد كل models في `database/models/index.js` وتجهيز الاتصال في `database/database.connection.js`. |
| `mysql2` | driver اتصال MySQL، ويستخدم أيضًا لإنشاء قاعدة البيانات قبل Sequelize (`database/database.connection.js:1-23`). |
| `multer` | رفع الملفات إلى filesystem من خلال service باسم `fileUplode` (`src/services/fileUplode/fileUplode.js`). |
| `socket.io` | realtime messaging/tracking/notifications على نفس HTTP server (`server.js:30-36`, `src/sockets/*.js`). |
| `nodemailer` | إرسال emails في reset password وإضافة مستخدم (`src/services/email/sendEmail.js`, `src/module/auth/auth.controller.js:318-325`, `src/module/user/user.controller.js:48-55`). |
| `dotenv` | تحميل `.env` في server وDB/email modules (`server.js:15`, `database/database.connection.js:7`, `src/services/email/sendEmail.js:5`). |
| `express-list-endpoints` | debug/startup: طباعة endpoints المسجلة في جدول عند التشغيل (`server.js:13`, `server.js:91-92`). |
| `nodemon` | dev script فقط: `npm run dev` يشغل `nodemon server.js`. |
| `xss` | موجود في dependencies لكنه غير مستخدم مباشرة في الكود الحالي؛ المستخدم فعليًا هو `express-xss-sanitizer`. |

### 1.3 Folder structure ومسؤولية كل مجلد

| Path | المسؤولية |
|---|---|
| `server.js` | entry point الفعلي. يحمل env، يجهز Express، middlewares العامة، Socket.IO، route bootstrap، DB connect، وlisten. |
| `src/server.js` | entry بديل/قديم لا يركب modules. لا يبدو مستخدمًا من `package.json`. |
| `src/module/` | كل feature module: routes/controller/validation. mounted prefixes موجودة في `src/module/bootstrap.js`. |
| `src/module/bootstrap.js` | مصدر truth لتركيب API prefixes: assets, audit, branches, chat, dashboard, fuel-logs, notifications, organization, roles-permissions, supervisor-delegates, tracking, tasks, users, vehicles, ثم auth. يحتوي static uploads و404 وglobal error handler. |
| `src/middleware/` | authentication, authorization, self-or-permission authorization, validation, rate limiter, error handler. |
| `src/services/` | shared services: audit logging, notifications, tracking visibility/emission, email sending/template, file upload. |
| `src/utils/` | helpers عامة: `ApiFeatures`, `AppError`, auth session/token resolution, password reset code generator. |
| `src/sockets/` | Socket.IO registration for chat and tracking. |
| `database/models/` | Sequelize models والعلاقات في `index.js`. |
| `database/config/` | Sequelize connection config. |
| `database/seeders/` | seed roles/permissions + demo data. |
| `database/scripts/` | scripts مثل backfill branch supervisors. |
| `docs/` | docs مساعدة مثل database schema. |
| `uploads/` | الملفات المرفوعة فعليًا، ومكشوفة static على `/uploads`. |

### 1.4 التشغيل والإعدادات

السكريبت الوحيد العملي في `package.json` هو:

```bash
npm run dev
```

وهو يشغل:

```bash
nodemon server.js
```

`npm test` لا يشغل tests فعلية، بل يرجع error ثابت.

`server.js` يقرأ `PORT` أو يستخدم `5000` (`server.js:29`). ثم ينشئ HTTP server (`server.js:30`) ويعلق Socket.IO عليه (`server.js:31-36`). بعد تجهيز الراوترات، ينادي `connectDB()` ثم يبدأ listen (`server.js:104-109`).

متغيرات البيئة المهمة من الكود:

| Variable | الاستخدام |
|---|---|
| `PORT` | port السيرفر، default 5000. |
| `HTTP_DEBUG` | لو ليست `"false"` يطبع incoming requests وauth/404 debug logs (`server.js:38,70-77`, `bootstrap.js:11,30-37`). |
| `JWT_SECRET` أو `JWT_SECRET_KEY` | سر JWT. غيابه يسبب 500 "JWT secret is not configured" (`src/utils/authSession.js:21-31`, `src/module/auth/auth.controller.js:35-43`). |
| `NODE_ENV` | لو ليس production، DB bootstrap يعمل `sequelize.sync({ alter: true })` ومحاولات إصلاح schema (`database/database.connection.js:282-285`). |
| DB config vars | مستخدمة في `database/config/database.js` و`database/database.connection.js`. الاتصال ينشئ DB لو غير موجودة (`database/database.connection.js:11-23`). |
| `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_SECURE`, `EMAIL_FROM_NAME` | خدمة الإيميل. عدم وجود user/pass يرمي Error عند الإرسال (`src/services/email/sendEmail.js:10-26`). |

---

## 2. دورة حياة الـ Request بالتفصيل

### 2.1 من وصول HTTP request إلى global middlewares

عند تشغيل `server.js`:

1. يتم تحميل `.env`.
2. يتم تسجيل handlers لـ `uncaughtException` و`unhandledRejection`؛ كلاهما يطبع الخطأ ثم `process.exit(1)` (`server.js:17-26`).
3. إذا `HTTP_DEBUG !== "false"` يتم تسجيل logger middleware يطبع method/originalUrl/host/content-type (`server.js:70-77`).
4. يتم تطبيق middlewares العامة بهذا الترتيب:
   - `express.json()` لتحليل JSON body (`server.js:79`).
   - `cors()` (`server.js:80`).
   - `hpp()` (`server.js:81`).
   - `helmet()` (`server.js:82`).
   - `xss()` (`server.js:83`).
5. يتم تخزين `io` داخل Express app عبر `app.set("io", io)` حتى controllers تقدر ترسل notifications realtime (`server.js:84`).
6. يتم تسجيل sockets: chat ثم tracking (`server.js:85-86`).
7. route `/` يرد `Hello World!` (`server.js:88`).
8. `bootstrap(app)` يركب كل API modules (`server.js:89`).

لا يوجد rate limiter شامل على كل routes. rate limiter الحالي مستخدم فقط في auth endpoints الحساسة.

### 2.2 routing: إزاي الطلب يوصل للـ controller

`src/module/bootstrap.js` يحتوي قائمة `mountedRouters`:

| Prefix | Router |
|---|---|
| `/api/v1/assets` | `assets.routes.js` |
| `/api/v1/audit` | `audit.routes.js` |
| `/api/v1/branches` | `branches.routes.js` |
| `/api/v1/chat` | `chat.routes.js` |
| `/api/v1/dashboard` | `dashboard.routes.js` |
| `/api/v1/fuel-logs` | `fuel-logs.routes.js` |
| `/api/v1/notifications` | `notifications.routes.js` |
| `/api/v1/organization` | `organization.routes.js` |
| `/api/v1/roles-permissions` | `roles-permissions.routes.js` |
| `/api/v1/supervisor-delegates` | `supervisor-delegates.routes.js` |
| `/api/v1/tracking` | `tracking.routes.js` |
| `/api/v1/tasks` | `tasks.routes.js` |
| `/api/v1/users` | `user.routes.js` |
| `/api/v1/vehicles` | `vehicles.routes.js` |
| `/api/v1/auth` | `auth.routes.js` |

التركيب يتم بـ `app.use(path, router)` لكل عنصر (`src/module/bootstrap.js:23-25`). auth يركب بعد باقي الراوترات وبقبله debug middleware اختياري (`bootstrap.js:27-37`). أي route غير مطابق يتحول إلى `AppError("Route ... not found", 404)` ثم global error handler (`bootstrap.js:43-55`).

### 2.3 Authentication بالـ JWT

الـ middleware `authenticate`:

```js
const authorizationHeader = req.headers.authorization || req.headers.Authorization;
if (!authorizationHeader || !String(authorizationHeader).startsWith("Bearer ")) return null;
return String(authorizationHeader).slice(7).trim();
```

ثم يستدعي `resolveAuthenticatedUserFromToken(token)` ويضع الناتج في `req.user` (`src/middleware/authenticate.js:4-19`).

داخل `authSession`:

1. `getJwtSecret()` يرجع `process.env.JWT_SECRET || process.env.JWT_SECRET_KEY` (`src/utils/authSession.js:21`).
2. لو السر غير موجود يرمي `AppError` 500 (`authSession.js:27-31`).
3. `jwt.verify(token, jwtSecret)` يفك التوكن (`authSession.js:34`).
4. user id يستخرج من `id` أو `userId` أو `sub` (`authSession.js:23,55`).
5. المستخدم يتحمل بـ `User.findByPk` مع `roleDetails.permissions` (`authSession.js:37-40`).
6. يرفض المستخدم لو محذوف soft أو غير active أو blocked (`authSession.js:42-44`).
7. يقارن `tokenVersion` داخل التوكن مع `user.tokenVersion`. لو غير متطابق أو غير integer يرجع 401 "Token has been invalidated" (`authSession.js:63-67`).

توقيع التوكن يحصل في auth controller عبر `jwt.sign({ id, roleId, tokenVersion }, secret, { expiresIn: "7d" })` تقريبًا (`src/module/auth/auth.controller.js:35-43`). logout/change password يرفعان `tokenVersion` لإبطال التوكنات القديمة (`auth.controller.js:182-225`).

### 2.4 Authorization/RBAC

`authorize(permissionKey)` يعتمد على `req.user` أولًا. لو غير موجود يرجع 401. ثم يستدعي `userHasPermission(req, permissionKey)` (`src/middleware/authorize.js:34-44`).

`userHasPermission`:

1. يقرأ role id من `req.user.roleId` أو `req.user.roleDetails.id` (`authorize.js:8-12`).
2. يحاول استخدام role المحمل مع user.
3. لو permission غير موجودة في النسخة المحملة، يعيد تحميل Role مع `Permission` include (`authorize.js:17-28`).
4. `hasPermission` تعتبر permission صحيحة لو `permission.key === permissionKey` أو `permission.name === permissionKey` (`authorize.js:4-6`).
5. يحفظ role المحمل في `req.user.roleDetails` ثم يرجع boolean (`authorize.js:30-31`).

### 2.5 self-access مقابل permission-based access

`authorizeSelfOrPermission(permissionKey)` يستخدم `req.params.id` افتراضيًا. المنطق:

```js
if (String(req.user.id) === String(ownerId)) return true;
return userHasPermission(req, permissionKey);
```

لو المستخدم يطلب مورده الشخصي يمر بدون permission إضافية. لو يطلب مورد مستخدم آخر لازم يمتلك permission المحددة (`src/middleware/authorizeSelfOrPermission.js:4-29`). هذا مستخدم مثل:

- `GET /api/v1/users/:id`: صاحب الحساب نفسه أو `users.view`.
- `PATCH /api/v1/users/:id`: صاحب الحساب نفسه أو `users.update`.
- تعديل/حذف task comment: صاحب التعليق أو `tasks.update` داخل controller (`src/module/tasks/tasks.controller.js:448-450,509-511`).

### 2.6 Joi validation

`validationMiddleware.validate(schema)` يدعم شكلين:

1. schema Joi مباشرة: يدمج `params + body + query + file/files` في payload واحد، ويستخدم `allowUnknown: true` و`stripUnknown: false` (`src/middleware/validation.js:24-42`).
2. object فيه `params/body/query/file/files`: يفحص كل جزء وحده بـ `stripUnknown: true`، ويستبدل `req.params`, `req.body`, و`req.query` بالنسخة validated (`validation.js:45-89`).

لو validation فشل، يجمع كل Joi messages بفواصل ويرمي `AppError(message, 400)` (`validation.js:15,64-65`). هذا يعني أن فشل validation يدخل global error handler ويرجع response موحد:

```json
{
  "meta": { "status": 400, "success": false },
  "error": { "message": "..." }
}
```

### 2.7 Error handling والرد الموحد

كل controllers تقريبًا تستخدم `try/catch` ثم `next(error)`. الـ 404 غير المطابق يولد `AppError`. الـ global handler في `src/middleware/globalErrorHandler.js` يطبع الخطأ كاملًا ثم يحوله إلى JSON.

الـ handler يتعامل صراحة مع:

- `SequelizeUniqueConstraintError`: 400 مع fields/sql/context (`globalErrorHandler.js:41-50`).
- `SequelizeForeignKeyConstraintError`: 400 (`globalErrorHandler.js:52-62`).
- `SequelizeValidationError`: 400 مع details (`globalErrorHandler.js:64-74`).
- `SequelizeDatabaseError`: 400 مع table/column/sql/code (`globalErrorHandler.js:76-88`).
- connection errors: 503 (`globalErrorHandler.js:90-94`).
- JWT errors: 401 (`globalErrorHandler.js:96-104`).
- module loading errors: 500 (`globalErrorHandler.js:106-113`).
- `AppError`: يستخدم `statusCode/message/context` من الخطأ (`globalErrorHandler.js:115-119`).

شكل الخطأ النهائي دائمًا:

```json
{
  "meta": { "status": 500, "success": false },
  "error": { "message": "Internal server error" }
}
```

مع إضافة `context` لو موجود (`globalErrorHandler.js:121-130`).

---

## 3. Services / Utils / Helpers المشتركة

### 3.1 `src/utils/appError.js`

كلاس خطأ بسيط يرث من `Error` ويخزن `statusCode`, `status`, `isOperational`, و`context`. مستخدم في middlewares/controllers/services لإرسال أخطاء متوقعة للـ error handler.

### 3.2 `src/utils/authSession.js`

المسؤول عن فك JWT وتحميل user مع role permissions. يستخدمه HTTP auth middleware وسوكت الشات. أهم قرار فيه هو `tokenVersion`: أي logout أو change password يرفع الرقم في DB، وبذلك كل التوكنات القديمة تصبح invalid (`authSession.js:63-67`).

### 3.3 `src/utils/apiFeatures.js`

Helper للـ list endpoints. يوفر:

- pagination: default page 1, limit 20, max 100 (`apiFeatures.js:3-5,144-157`).
- filter: يحذف reserved query fields، ويدعم operators مثل `gt/gte/lt/lte/ne/eq/in/notIn/like/between` (`apiFeatures.js:36-47,160-202`).
- sort: يدعم `sort=date`, `sort=period`, `sort=name`, أو قائمة fields مع `-field` للـ DESC (`apiFeatures.js:204-240 تقريبًا`).
- fields: يحدد attributes ويستبعد sensitive fields مثل `password/resetCode`.
- search: يبني OR على fields المحددة باستخدام Sequelize.
- pagination meta: يرجع page/limit/pages/total.

المستخدمون الفعليون: users, tasks, vehicles, assets, fuel logs, roles/permissions, audit وغيرها من list controllers.

### 3.4 `src/utils/passwordReset.js`

يولد reset code من الاسم غالبًا لاستخدامه في create user وforgot password. يستخدم في `auth.controller.js` و`user.controller.js`.

### 3.5 `src/services/audit.service.js`

`logActivity(req, event, options)` يكتب دائمًا في `ActivityLog`، ويكتب في `AuditLog` فقط إذا:

1. `options.audit !== false`.
2. action ضمن `MUTATING_ACTIONS`.
3. `oldValue` و`newValue` مختلفان بعد normalization (`src/services/audit.service.js:93-126`).

يعني read أو log-only events مثل message sent/location ping غالبًا تمر بـ `{ audit: false }` حتى لا تكتب audit log. actions مثل `created/updated/deleted/handover/approved/rejected/route_ended` تتحول إلى audit action normalized مثل `create/update/delete/assign` (`audit.service.js:3-60`).

### 3.6 `src/services/notification.service.js`

`notifyUser(userId, { title, body, type, payload/data }, { io, transaction })`:

- لو `userId` غير موجود يرجع `null`.
- ينشئ row في `notifications`.
- لو `io` موجود يرسل realtime إلى room `user:${userId}` باسم event `new_notification` (`notification.service.js:5-25`).

مستخدم في tasks, chat, vehicles, assets, fuel logs.

### 3.7 `src/services/tracking.service.js`

يحتوي منطق visibility للتتبع:

- `getDelegateForTracking` يحمل user مع role والفرع.
- `isTrackableDelegate` يقبل roles `rep` و`delegate`.
- `saveDelegateLocation` ينشئ `DelegateLocation`.
- `getTrackingScopeForUser` يحدد هل المستخدم admin أو supervisor أو self tracking user.
- `getVisibleDelegateIdsForUser`:
  - admin يرى المستخدمين بأدوار `rep/delegate`.
  - supervisor يرى مستخدمي فروعه ومندوبيه في `SupervisorDelegate`.
  - rep/delegate يرى نفسه فقط.
- `getTrackingRoomsForUser`: admin يدخل `tracking:all`، supervisor يدخل `branch:{id}:tracking`.
- `emitDelegateLocation`: يرسل `delegate_location_updated` إلى `tracking:all`, `user:{delegateId}`, `branch:{branchId}:tracking`, وغرف supervisors المباشرين (`tracking.service.js:233-273`).

### 3.8 `src/services/fileUplode/fileUplode.js`

مكتوب باسم `fileUplode` مع alias `fileUpload`. يبني multer disk storage:

- default path: `uploads`.
- default max size: 10MB.
- default mime prefixes: `image/`, `video/`.
- ينشئ المجلد بـ `fs.mkdirSync(uploadPath, { recursive: true })`.
- ينظف الاسم الأصلي بإزالة المسافات والرموز غير الآمنة.
- اسم الملف: `${randomUUID()}-${originalName}${extension}`؛ احتمالية التضارب ضعيفة جدًا بسبب UUID (`fileUplode.js:31-57`).

### 3.9 `src/services/email/sendEmail.js` و`emailTemplate.js`

`sendEmail` ينشئ transporter من env ويبعث email HTML أو text. `emailTemplate` تعمل escaping للـ title/message قبل إدخالهما في HTML (`emailTemplate.js:1-12`). `tls.rejectUnauthorized: false` موجود، وهي نقطة مخاطرة أمنية موضحة لاحقًا (`sendEmail.js:23-25`).

### 3.10 `src/module/chat/chat.service.js`

رغم أنه داخل module، هو service حقيقي يستخدمه HTTP controller وSocket.IO. يوفر:

- التأكد من participant في chat (`assertChatParticipant`).
- التأكد من أن supervisor مسجل ضمن branch الخاصة بالdelegate قبل إنشاء chat (`assertSupervisorAssignedToDelegateBranch`).
- إنشاء chat message/direct message.
- mark read.
- emit events: `new_message`, `messages_read`.
- notify receiver.
- log message activity بدون audit (`audit: false`).

---

## 4. Business Logic لكل Module

### 4.1 Auth

`register` ينشئ user من body بعد validation، ثم يسجل activity. `login` يقبل `identifier` email أو phone pattern، يبحث عن user، يرفض المحذوف/غير active/blocked، يقارن password بـ bcrypt، يحدث `lastLoginAt`، يكتب login activity، ويرجع token. `logout` ليس stateful session delete؛ يرفع `tokenVersion` وبالتالي يلغي كل التوكنات الحالية للمستخدم، وهذا مذكور في تعليق الكود (`auth.controller.js:182-191`). `changePassword` يطلب current password، يغير password، يمسح reset code، ويرفع tokenVersion (`auth.controller.js:203-225`).

Forgot/reset password:

- `forgotPassword` لا يكشف غالبًا هل الحساب موجود؛ يرجع رسالة عامة للحساب غير الموجود/المحذوف.
- لو الحساب موجود بلا email يرجع 400.
- يولد reset code ويحدد expiry ويرسل email (`auth.controller.js:250-330`).
- `verifyResetCode` يبحث بالcode ويتأكد من الصلاحية.
- `resetPassword` يغير password ويمسح reset fields ويرفع tokenVersion.

### 4.2 Users

`allUsers` يخفي soft-deleted users افتراضيًا عبر `isDeleted = false` إلا لو `includeDeleted` (`user.controller.js:86-100 تقريبًا`). `oneUser` كذلك يخفي المحذوف unless مسار/منطق يسمح. `addUser` يولد reset code ويرسل email reset link، ولو الإيميل فشل يحذف المستخدم الذي أنشئ لتجنب حساب بلا تسليم بيانات الدخول (`user.controller.js:38-68`).

Soft delete:

- `DELETE /users/:id` و`DELETE /users/:id/soft` ينفذان `softDeleteUser`.
- يغير `isDeleted: true`, `isActive: false`, `status: "inactive"` ولا يحذف row (`user.controller.js:188-201`).
- تأثيره: authentication يرفض المستخدم لاحقًا لأن `authSession` يفحص `isDeleted/isActive/isBlocked` (`authSession.js:42-44`).
- العلاقات التي تشير للمستخدم تبقى كما هي لأن row لم يحذف.

Hard delete:

- `DELETE /users/:id/hard` ينفذ `user.destroy()` (`user.controller.js:220-230`).
- بما أن علاقات مثل `Task.assignedById/assignedToId` تستخدم `onDelete: "RESTRICT"` (`database/models/Task.js:21-33`)، حذف user له مهام مرتبطة قد يفشل بـ FK constraint.

Profile image:

- `PATCH /users/:id/image` و`/:id/profile-image` يرفعان ملف `image` إلى `uploads/users`.
- يخزن المسار normalized في `profileImage` (`user.controller.js:248-261`).
- لا يوجد حذف للملف القديم عند الاستبدال.

### 4.3 Branches وBranch supervisor logic

يوجد نوعان من علاقة supervisor بالفرع:

1. `Branch.supervisorId` كـ `primarySupervisor` (`database/models/Branch.js:29-32`, `database/models/index.js:100-101`).
2. علاقة many-to-many عبر `BranchUser` بـ `relationType: "supervisor"` وalias `branch.supervisors` (`database/models/index.js:76-97`).

عند إضافة supervisor:

- يتحقق أن branch موجودة.
- يتحقق أن user موجود وله role slug `supervisor` غالبًا من `getSupervisorUserById`.
- ينشئ أو يجد row في `BranchUser` بـ relationType supervisor.
- لو `branch.supervisorId` فارغ فقط، يجعله هذا supervisor الأساسي (`branches.controller.js:184-214`).

عند حذف supervisor:

- يحذف row من `BranchUser`.
- لو المحذوف هو `branch.supervisorId`، يبحث عن أول supervisor متبقٍ بترتيب `id ASC` ويجعله primary، أو null لو لا يوجد (`branches.controller.js:237-270`).

هذا يعني أن primary supervisor ليس بالضرورة أول supervisor دائمًا؛ هو أول واحد أضيف عندما كان primary فارغًا، ثم عند حذفه fallback يعتمد على أصغر id في `branch_users`.

Members:

- الكود يصرح أن `BranchUser(member)` سجل تاريخي فقط، وأن `users.branchId` هو مصدر الحقيقة الحالي للعضوية (`database/models/BranchUser.js:4`, `branches.controller.js:424`).
- `addBranchMember` يحدث `user.branchId = branch.id` بالإضافة إلى BranchUser.
- `removeBranchMember` يعمل historical row ثم `user.branchId = null`.

### 4.4 Tasks

إنشاء task:

- ينشئ Task داخل transaction.
- يضع `assignedById = req.user.id`.
- ينشئ `TaskUpdate` أولي note: `Task created`.
- يسجل audit/activity.
- بعد commit يرسل notification للمستخدم المعين `task.assignedToId` بعنوان `New task assigned` (`tasks.controller.js:48-107`).

Status update:

- يحدث `status`.
- لو status `done` أو `completed` يضع `completedAt = new Date()`، وإلا null.
- ينشئ `TaskUpdate` بالstatus والnote والattachmentUrl.
- يرسل notification إلى `assignedById` فقط لو status `completed` أو `cancelled` (`tasks.controller.js:165-238`).

Reassignment:

- يتحقق أن task موجودة.
- يتحقق أن assignee الجديد موجود.
- يحفظ `previousAssignedToId`.
- يحدث `assignedToId`.
- ينشئ `TaskUpdate` note نصها: `Task reassigned from user X to user Y`.
- يسجل audit action `reassigned`.
- بعد commit يرسل notification فقط للمستخدم الجديد، وليس القديم (`tasks.controller.js:245-326`).

Comments:

- إضافة comment تتطلب `tasks.update`.
- تعديل/حذف comment لا يمران عبر `authorize("tasks.update")` في الراوتر؛ بدلاً من ذلك controller يسمح لصاحب التعليق أو من لديه `tasks.update` عبر `canAccessSelfOrPermission` (`tasks.controller.js:431-540`).

Cancel/delete:

- `DELETE /tasks/:id` و`PATCH /tasks/:id/cancel` لا يحذفان row، بل يغيران status إلى `cancelled` ويضيفان `TaskUpdate` ويرسلان notification إلى `assignedById` (`tasks.controller.js:543-614`).

### 4.5 Vehicles وVehicle handover / Custody

الموديل القديم `VehicleAssignment` موجود ومعلق عليه أنه deprecated وأن `Custody + VehicleHandover` هو الآلية النشطة منذ 2026-07-03 (`database/models/VehicleAssignment.js:4`). endpoints القديمة للassignments محفوظة read-only history.

Current holder:

- `getCurrentVehicleHolder` يبحث أولًا عن `Custody` مفتوحة: `itemType = "vehicle"`, `itemId = vehicleId`, `returnedAt = null`.
- لو وجدها يرجع holder من custody.
- وإلا يرجع fallback من `VehicleAssignment` المفتوحة غالبًا.

Handover lifecycle:

1. يتحقق route param `:id` يساوي `body.vehicleId`; لو mismatch يرجع 400 (`vehicles.controller.js:380-386`).
2. يتحقق أن vehicle موجودة.
3. يقرأ holder الحالي.
4. يحدد `handedOverById` من holder المفتوح أو `req.user.id` (`vehicles.controller.js:395-405`).
5. لو holder الحالي مصدره `custody`، يغلق العهدة القديمة بتعيين `returnedAt = new Date()` و`conditionOnReturn = receiverNotes` (`vehicles.controller.js:407-415`).
6. يفتح `Custody` جديدة:
   - `custodianId = toUserId`
   - `itemType = "vehicle"`
   - `itemId = vehicle.id`
   - `assignedBy = handedOverById`
   - `handoverOdometer`, `handoverFuelLevel`, `receiverNotes`, `hasReceiverIssue` (`vehicles.controller.js:417-431`).
7. ينشئ `VehicleHandover` record مرتبط بالcustody الجديدة ويخزن نفس odometer/fuel/issue details (`vehicles.controller.js:433-446`).
8. يحدث vehicle إلى `status: "assigned"` و`currentOdometer = odometerReading` (`vehicles.controller.js:448-454`).
9. يسجل audit action `handover`.
10. بعد commit: لو `hasIssue = true` يرسل notification لكل supervisors في فرع المركبة بعنوان `Vehicle received with issue` ونوع `vehicle_handover_issue` (`vehicles.controller.js:475-497`).

نقطة مهمة: لو `hasIssue = false` لا يوجد notification للـ supervisors. لا يوجد notification للمستلم نفسه عند handover، فقط issue escalation للمشرفين.

Vehicle checks/status logs:

- check يسجل حالة فحص مرتبطة بالمركبة ومن قام بالفحص.
- status log يغير حالة vehicle ويسجل log operational.
- كلاهما تحت `vehicles.manage`.

### 4.6 Assets

الأصول لها CRUD وassign/return.

Assign asset:

- يتحقق asset وuser.
- غالبًا يمنع assign لو asset غير available أو له assignment مفتوح.
- ينشئ `AssetAssignment` ويغير status إلى assigned/in_use.
- يسجل audit.

Return asset:

- يبحث عن open assignment.
- يغلقه بـ `returnedAt`.
- يحدث asset status غالبًا إلى `returned`.
- يرسل notification إلى supervisors في branch، وإذا لا يوجد supervisors يستخدم `assignedById` كfallback (`assets.controller.js:351-356`).

Asset notifications تعتمد على `getBranchSupervisorIds` الذي يقرأ many-to-many supervisors ويستخدم primarySupervisor كfallback فقط إذا لا يوجد supervisors في القائمة (`assets.controller.js:47-69`).

### 4.7 Fuel logs وApproval

إنشاء fuel log:

- route `POST /fuel-logs` يتطلب `fuel.create` ويرفع `receiptImage` قبل validation.
- الملف يخزن في `uploads/fuel-logs`، max 5MB، image only (`fuel-logs.routes.js:18-27`).
- controller يضع `userId = req.user.id`.
- `delegateId` من body أو null.
- `approvalStatus` default `pending`.
- `receiptImage/receiptImageUrl` يأخذان مسار الملف إن وجد (`fuel-logs.controller.js:43-61`).
- بعد الإنشاء يسجل activity/audit، ثم يحدد supervisors من branch الخاصة بالمركبة.
- يرسل لكل supervisor notification `Fuel log awaiting approval` (`fuel-logs.controller.js:64-113`).

تحديد supervisors:

- يقرأ `branch.supervisors` many-to-many.
- لو القائمة فارغة فقط، يستخدم `branch.primarySupervisor`.
- لو الفرع غير موجود أو لا يوجد branchId يرجع [] (`fuel-logs.controller.js:18-40`).

Approval/rejection:

- approve/reject يتطلبان `fuel.approve` في routes.
- approve يضع:
  - `approvedBy = req.user.id`
  - `approvalStatus = "approved"`
  - `approvedAt = now`
  - `rejectionReason = null`
- ثم يرسل notification لصاحب fuel log `fuelLog.userId` (`fuel-logs.controller.js:181-225`).
- reject يضع `approvalStatus = "rejected"` و`rejectionReason` ويرسل notification لصاحب fuel log (`fuel-logs.controller.js:237-284`).

الكود لا يتحقق أن الموافق supervisor فعلي للفرع؛ التحقق الحالي permission-based فقط عبر `fuel.approve`.

### 4.8 Tracking / Routes

Location ping HTTP:

- `POST /tracking/location` يتطلب `tracking.submit`.
- يحفظ DelegateLocation ويرسل event عبر `emitDelegateLocation`.
- يسجل activity `location_ping` بدون audit.

Visibility:

- endpoints الخاصة بمشاهدة latest/history تتطلب `tracking.view` غالبًا، إلا route history فيها self-access مخصص.
- `GET /tracking/routes/history`: لو `userId` غير موجود أو يساوي `req.user.id` يسمح ويجعل `req.query.userId = req.user.id`; لو userId مختلف يتطلب `tracking.view` (`tracking.routes.js:31-42,58`).

Route lifecycle:

Start:

- يمنع وجود open route لنفس المستخدم ب`endedAt = null` وstatus `active/in_progress`.
- ينشئ route بـ `delegateId = req.user.id`, `userId = req.user.id`, optional vehicle/task/start coords.
- status يصبح `in_progress`.
- يسجل `route_started` (`tracking.controller.js:262-306`).

Append points:

- route يجب أن تكون موجودة.
- فقط صاحب route (`route.delegateId`) يقدر يضيف points.
- يمنع الإضافة لو route مغلقة أو completed/cancelled.
- يحسب sequence من عدد النقاط الحالي + index + 1.
- bulkCreate للنقاط ثم status `in_progress`.
- يسجل `route_points_appended` (`tracking.controller.js:312-389`).

End:

- فقط صاحب route.
- يمنع إنهاء route مغلقة.
- يرتب points حسب `sequence`.
- يحسب `totalDistanceKm` بدالة Haversine/route distance داخل controller.
- يضع `endedAt/endTime/endLat/endLng/totalDistanceKm/distanceKm/status = completed`.
- لو لا توجد نقاط كافية تكون distance null وتظهر رسالة خاصة (`tracking.controller.js:396-461`).

### 4.9 Chat

يوجد نوعان:

1. `Chat` بين supervisor وdelegate.
2. `Message` direct بين sender/receiver.

إنشاء supervisor-delegate chat:

- يتطلب `chat.send`.
- يتحقق أن delegate له branch.
- يتحقق أن supervisor موجود ومضاف إلى branch الخاصة بالdelegate عبر `branch.supervisors`.
- لو غير مضاف يرجع 400 (`chat.service.js:38-80`).

إرسال message:

- chat message يتطلب body غير فارغ.
- direct message يمنع إرسال الشخص لنفسه، ويتطلب body أو attachment.
- `emitNewMessageEvent` يرسل:
  - للـ chat room `chat:{id}` ولـ `user:{supervisorId}` و`user:{delegateId}`.
  - للdirect: `user:{receiverId}` و`user:{senderId}`.
- `notifyMessageReceiver` يرسل Notification للreceiver.
- activity log بدون audit (`chat.service.js:83-305`).

Read receipts:

- chat read يحدث كل unread messages في chat التي senderId != reader.
- direct read يضع `isRead = true`.
- events باسم `messages_read` ترسل للغرف/المستخدمين المعنيين (`chat.service.js:141-193,355-387`).

### 4.10 Notifications

كل notification endpoints scoped للمستخدم الحالي ولا تحتاج permission إضافية؛ فقط auth. هذا مذكور في comments لأن لا توجد seeded notifications permission (`notifications.routes.js:9-14`).

- list: يفلتر بـ `userId = req.user.id`.
- mark read: يتحقق أن notification للمستخدم الحالي.
- read-all: يحدث كل notifications الخاصة بالمستخدم.

### 4.11 Audit

`GET /api/v1/audit/logs` يتطلب `audit.view`. controller يجمع `AuditLog` و/أو `ActivityLog` حسب query `logType`، مع filters date/user/entity/module. `AuditLog` للmutating changes المهمة، و`ActivityLog` لكل event سجله `logActivity`.

### 4.12 Roles / Permissions

roles-permissions module يسمح بإدارة:

- roles list/create/get/update/delete.
- permissions list.
- role permissions get/replace.

حذف role يتم داخل transaction ويتحقق من system roles/relations غالبًا، ثم يحذف role permissions قبل role (`roles-permissions.controller.js:173-202`). استبدال permissions يحذف كل RolePermission للrole ثم ينشئ المجموعة الجديدة (`roles-permissions.controller.js:256-308`).

### 4.13 Supervisor Delegates

كل routes تحت `router.use(authenticate, authorize("supervisor_delegates.manage"))`. الموديول يدير mapping بين supervisorId وdelegateId، مع `isActive`. يستخدم هذا mapping في tracking visibility بجانب branch supervisors (`tracking.service.js:142-185,220-228`).

### 4.14 Organization

`GET /organization` يحتاج authentication فقط. `POST/PUT/PATCH` تتطلب `organization.manage`. save غالبًا ينشئ أو يحدث سجل organization ببيانات الاسم والضرائب والسجل التجاري والحالة.

### 4.15 Dashboard

`GET /dashboard/summary` يحتاج authentication فقط، ولا يطلب `dashboard.view` رغم وجود ذاكرة سابقة تشير لإضافة endpoint. controller يعد users غير المحذوفين، branches, vehicles, assets, tasks, fuel status, إلخ (`dashboard.controller.js:31-70 تقريبًا`).

### 4.16 Keeta Delivery Orders

تمت إضافة module جديد للأوردرات القادمة من Keeta. مصدر الحقيقة في الداتا هو `DeliveryOrder` و`OrderStatusLog`:

- `database/models/DeliveryOrder.js`: يخزن `keetaOrderId` كرقم خارجي unique، والمندوب `delegateId`، وحالة الأوردر، ونقطة الاستلام والتسليم، ومواعيد `assignedAt/pickedUpAt/deliveredAt`، وبيانات العميل، و`sourcePayload` للاحتفاظ بالpayload الأصلي.
- `database/models/OrderStatusLog.js`: يسجل timeline لتغييرات الحالة بنفس فكرة `TaskUpdate`، وفيه `orderId`, `userId`, `status`, `note`, `metadata`.
- العلاقات مضافة في `database/models/index.js`: المستخدم له `deliveryOrders`، والأوردر `belongsTo` المندوب، والأوردر له `statusLogs`.

Webhook Keeta:

- endpoint: `POST /api/v1/integrations/keeta/orders`.
- route مركب من `src/module/bootstrap.js` على `/api/v1/integrations/keeta`.
- قبل controller يعمل `verifyKeetaWebhook`، ويقبل إما header `x-keeta-secret` مطابق لـ `KEETA_WEBHOOK_SECRET`/`KEETA_SECRET`، أو HMAC SHA256 في `x-keeta-signature`/`x-signature`.
- `server.js` يحتفظ بـ `req.rawBody` داخل `express.json({ verify })` حتى يتم حساب HMAC على النص الأصلي للطلب.

تحديد المندوب:

- لو Keeta أرسلت `delegateId`، يتم التحقق أن المستخدم موجود، active، غير محذوف، ودوره `rep` أو `delegate`.
- لو أرسلت `delegatePhone` فقط، يتم البحث عن مندوب بنفس رقم الهاتف.
- لو لم ترسل مندوب، controller يستخدم آخر `DelegateLocation` لكل مندوب active/trackable، ثم يحسب أقرب مندوب لنقطة الاستلام باستخدام Haversine (`src/module/integrations/keeta.controller.js`).
- عند الإنشاء يتم إنشاء `OrderStatusLog` أولي، تسجيل activity، وإرسال notification للمندوب بعنوان `New Keeta order assigned`.
- لو وصل نفس `keetaOrderId` مرة ثانية، يرجع الأوردر الحالي بدل إنشاء duplicate.

Frontend/API orders:

- `GET /api/v1/orders`: لو المستخدم لديه `orders.view` يرى كل الأوردرات مع فلاتر `status`, `delegateId`, `dateFrom`, `dateTo`. لو لا يملكها، يتم إجباره على `delegateId = me`.
- `GET /api/v1/orders?delegateId=me`: المندوب يرى أوردراته فقط.
- `GET /api/v1/orders/:id`: صاحب الأوردر أو من لديه `orders.view` يرى التفاصيل، status logs، ومدة التنفيذ المحسوبة.
- `PATCH /api/v1/orders/:id/status`: صاحب الأوردر يحتاج `orders.update`، والمستخدم الإداري صاحب `orders.view` مسموح له أيضًا. تحديث `in_progress` يملأ `pickedUpAt` لو فارغ، و`delivered` يملأ `pickedUpAt/deliveredAt`.

---

## 5. نظام الصلاحيات RBAC

### 5.1 الصلاحيات المزروعة ومعناها العملي

المصدر: `database/seeders/seedRolesAndPermissions.js:12-43`.

| Permission | المعنى العملي |
|---|---|
| `users.view` | رؤية المستخدمين أو مستخدم غير الذات. |
| `users.manage` | موجودة وممنوحة لبعض الأدوار، لكن أغلب routes تستخدم create/update/delete/view الأكثر تحديدًا. |
| `users.create` | إنشاء مستخدمين من admin API. |
| `users.update` | تحديث بيانات مستخدمين غير الذات، أو fallback بجانب self access. |
| `users.delete` | soft/hard delete للمستخدمين. |
| `organization.manage` | إنشاء/تعديل إعدادات المؤسسة. |
| `roles.manage` | إدارة roles metadata ورؤية role permissions. |
| `permissions.manage` | رؤية permissions واستبدال permissions الخاصة بدور. |
| `branches.manage` | كل عمليات branches/members/supervisors. |
| `assets.view` | قراءة assets وassignments. |
| `assets.manage` | إنشاء/تعديل/حذف/تسليم/استرجاع assets. |
| `tasks.create` | إنشاء tasks. |
| `tasks.assign` | إعادة تعيين task. التعليق في seeder يقول إنها محجوزة كworkflow مميز عن create/update. |
| `tasks.update` | تحديث status/details/comments/cancel. |
| `tasks.view` | قراءة tasks. |
| `chat.send` | كل عمليات chat الحالية: discovery, list, send, read. |
| `vehicles.manage` | إدارة المركبات، checks/status logs/handovers. |
| `vehicles.track` | قراءة المركبات وتتبع حالتها/history. |
| `tracking.view` | رؤية locations/history لمستخدمين آخرين أو نطاق إداري. |
| `tracking.submit` | إرسال location ping، start/append/end route للمستخدم نفسه. |
| `fuel.create` | إنشاء fuel logs. |
| `fuel.view` | قراءة fuel logs. |
| `fuel.update` | تحديث fuel log. |
| `fuel.delete` | حذف fuel log. |
| `fuel.approve` | approve/reject fuel log. |
| `orders.view` | رؤية كل أوردرات Keeta وتفاصيل المندوبين والمدة والتايملاين. |
| `orders.update` | تحديث حالة أوردر Keeta للمندوب صاحب الأوردر. |
| `supervisor_delegates.manage` | إدارة mapping supervisor-delegate. |
| `reports.view` | مزروعة كاحتياطي، ولا توجد reports routes حاليًا. |
| `audit.view` | قراءة audit/activity logs. |

### 5.2 توزيع permissions على roles

الـ `super_admin` يأخذ كل permissions (`seedRolesAndPermissions.js:112-125`). `admin` يأخذ أولًا user/organization permissions (`seedRolesAndPermissions.js:127-153`) ثم permissions إضافية في map: assets, tracking, fuel update/delete, supervisor delegates (`seedRolesAndPermissions.js:155-167`). `supervisor` يأخذ assets/tracking/supervisor_delegates فقط. `rep` و`delegate` يأخذان `tracking.submit` فقط (`seedRolesAndPermissions.js:168-170`).

ملاحظة: هذا التوزيع يعني أن permissions مثل `tasks.*`, `chat.send`, `vehicles.*`, `fuel.create/view/approve`, `roles.manage`, `permissions.manage`, `audit.view` ممنوحة افتراضيًا فقط لـ `super_admin` إلا لو تغيرت DB لاحقًا.

### 5.3 Route permission table

| Route | Guard | السبب المنطقي |
|---|---|---|
| `POST /api/v1/auth/register` | public + validation | تسجيل حساب بدون token، لكن role/status admin fields ممنوعة في validation. |
| `POST /api/v1/auth/login` | public + authRateLimiter | إصدار JWT؛ rate limited لأنها نقطة brute-force. |
| `GET /api/v1/auth/me` | authenticated | إرجاع الحساب الحالي فقط. |
| `POST /api/v1/auth/logout` | authenticated | يرفع tokenVersion للمستخدم الحالي. |
| `PATCH /api/v1/auth/change-password` | authenticated | تغيير كلمة مرور الحساب الحالي بعد current password. |
| `POST /api/v1/auth/forgot-password` | public + authRateLimiter | طلب reset code، rate limited. |
| `POST /api/v1/auth/verify-reset-code` | public + authRateLimiter | التحقق من reset code. |
| `POST /api/v1/auth/reset-password` | public + authRateLimiter | تغيير password بالcode. |
| `POST /api/v1/auth/login-test` | public | test/debug endpoint، مخاطرة لأنه غير محمي. |
| `GET /api/v1/users` | `users.view` | قراءة قائمة المستخدمين. |
| `POST /api/v1/users` | `users.create` | إنشاء حساب مستخدم. |
| `GET /api/v1/users/:id` | self أو `users.view` | المستخدم يرى نفسه، الإدارة ترى غيرها. |
| `PATCH/PUT /api/v1/users/:id` | self أو `users.update` | المستخدم يحدث نفسه، الإدارة تحدث غيرها. |
| `DELETE /api/v1/users/:id` | `users.delete` | soft delete يؤثر على الدخول والحساب. |
| `DELETE /api/v1/users/:id/hard` | `users.delete` | حذف فعلي مع FK risks. |
| `PATCH /api/v1/users/:id/image` | self أو `users.update` | صورة الحساب تخص المستخدم أو الإدارة. |
| `GET /api/v1/users/:id/branches` | `branches.manage` | رؤية branch memberships إدارية. |
| `GET /api/v1/users/:id/supervised-branches` | self أو `users.view` | supervisor يرى فروعه أو الإدارة ترى أي مستخدم. |
| `GET/POST/PATCH /api/v1/branches...` | `branches.manage` | كل عمليات الفرع/members/supervisors تؤثر على التنظيم. |
| `GET /api/v1/assets` | `assets.view` | قراءة أصول. |
| `POST/PATCH/PUT/DELETE /api/v1/assets` | `assets.manage` | تغيير بيانات/حيازة الأصول. |
| `POST /api/v1/assets/:id/assign` | `assets.manage` | تسليم أصل لمستخدم. |
| `PATCH /api/v1/assets/:id/return` | `assets.manage` | إغلاق assignment واسترجاع أصل. |
| `GET /api/v1/assets/:id/assignments` | `assets.view` | قراءة تاريخ تسليم الأصل. |
| `GET /api/v1/tasks` | `tasks.view` | قراءة مهام. |
| `POST /api/v1/tasks` | `tasks.create` | إنشاء task وتعيينها. |
| `PATCH /api/v1/tasks/:id/status` | `tasks.update` | تغيير lifecycle status. |
| `PATCH /api/v1/tasks/:id/reassign` | `tasks.assign` | workflow مستقل لتغيير assignee. |
| `POST /api/v1/tasks/:id/comments` | `tasks.update` | لا توجد `tasks.comment`; التعليقات treated as updates. |
| `PATCH/DELETE /api/v1/tasks/:taskId/comments/:commentId` | auth + self أو `tasks.update` داخل controller | صاحب التعليق يقدر يعدل/يحذف؛ غيره يحتاج permission. |
| `PATCH /api/v1/tasks/:id/cancel` و`DELETE /tasks/:id` | `tasks.update` | delete ممثل كcancel لعدم وجود `tasks.delete`. |
| `GET /api/v1/vehicles` | `vehicles.track` | read-side fleet visibility. |
| `POST/PATCH/PUT/DELETE /api/v1/vehicles` | `vehicles.manage` | تغيير بيانات fleet. |
| `GET /vehicles/:id/current-holder/handovers/assignments/checks/status-logs` | `vehicles.track` | قراءة operational history. |
| `POST /vehicles/:id/checks/status-logs/handover` | `vehicles.manage` | writes تغير حالة المركبة/الحيازة. |
| `GET /api/v1/fuel-logs` | `fuel.view` | قراءة سجلات الوقود. |
| `POST /api/v1/fuel-logs` | `fuel.create` | إنشاء سجل وقود. |
| `PATCH /api/v1/fuel-logs/:id` | `fuel.update` | تعديل سجل وقود. |
| `DELETE /api/v1/fuel-logs/:id` | `fuel.delete` | حذف سجل وقود. |
| `PATCH /api/v1/fuel-logs/:id/approve/reject` | `fuel.approve` | اعتماد/رفض مالي/تشغيلي. |
| `POST /api/v1/tracking/location` | `tracking.submit` | إرسال موقع المستخدم الحالي. |
| `GET /api/v1/tracking/latest/delegates...` | `tracking.view` | رؤية مواقع الآخرين. |
| `POST/PATCH /api/v1/tracking/routes...` | `tracking.submit` | route lifecycle للمستخدم نفسه. |
| `GET /api/v1/tracking/routes/history` | self أو `tracking.view` | المستخدم يرى تاريخه، الإدارة ترى غيره. |
| `POST /api/v1/integrations/keeta/orders` | Keeta secret/HMAC فقط | استقبال أوردر خارجي بدون JWT مع تحقق مستقل من مصدر Keeta. |
| `GET /api/v1/orders` | self scope أو `orders.view` | المندوب يرى أوردراته فقط، والمشرف يرى كل الأوردرات. |
| `GET /api/v1/orders/:id` | owner أو `orders.view` | تفاصيل الأوردر حساسة لأنها تشمل العميل والمسار والمندوب. |
| `PATCH /api/v1/orders/:id/status` | owner + `orders.update` أو `orders.view` | المندوب يحدث حالة أوردره، والإدارة تستطيع التصحيح/المتابعة. |
| `POST/GET/PATCH /api/v1/chat...` | `chat.send` | permission واحدة لكل messaging behaviors الحالية. |
| `GET/PATCH /api/v1/notifications...` | authenticated فقط | notifications scoped للحساب الحالي ولا توجد permission مزروعة. |
| `GET /api/v1/audit/logs` | `audit.view` | logs حساسة إدارية. |
| `GET/POST/PATCH/DELETE /api/v1/roles-permissions/roles...` | `roles.manage` | إدارة roles metadata. |
| `GET /api/v1/roles-permissions/permissions` | `permissions.manage` | رؤية permissions. |
| `PUT /api/v1/roles-permissions/roles/:id/permissions` | `permissions.manage` | تغيير RBAC grants. |
| كل `/api/v1/supervisor-delegates...` | `supervisor_delegates.manage` | تغيير علاقات إشراف مؤثرة في tracking visibility. |
| `GET /api/v1/organization` | authenticated | قراءة إعدادات المؤسسة لمستخدم مسجل. |
| `POST/PUT/PATCH /api/v1/organization` | `organization.manage` | تعديل بيانات المؤسسة. |
| `GET /api/v1/dashboard/summary` | authenticated فقط | summary عام للمسجلين، لا يوجد permission route-level حاليًا. |

---

## 6. Uploads

### 6.1 التخزين والمسارات

`bootstrap` يكشف `uploads` static على `/uploads` (`src/module/bootstrap.js:18`). الملفات تخزن نسبيًا من جذر backend:

- user images: `uploads/users` (`src/module/user/user.routes.js:22-26`).
- fuel receipts: `uploads/fuel-logs` (`src/module/fuel-logs/fuel-logs.routes.js:18-22`).
- default service path: `uploads`.

### 6.2 naming convention

`fileUplode` يستخدم:

```js
`${randomUUID()}-${originalName}${extension}`
```

مع تنظيف `originalName` (`src/services/fileUplode/fileUplode.js:15-19,44-48`). وجود UUID يجعل تضارب الأسماء شبه معدوم.

### 6.3 الأنواع والأحجام

الفلترة تعتمد على `file.mimetype.startsWith(prefix)`. default يسمح `image/` و`video/`; user/fuel routes تقصرها على `image/`. حجم user/fuel 5MB. default 10MB (`fileUplode.js:7-9,21-57`, route files المذكورة).

رسالة الخطأ دائمًا "Only images and videos are allowed!" حتى لو route يسمح images فقط؛ هذه رسالة غير دقيقة في fuel/user.

### 6.4 تنظيف الملفات القديمة

لا يوجد كود لحذف الملف القديم عند:

- تغيير user profile image.
- تحديث fuel log بصورة receipt جديدة.

`buildFuelLogPayload` يحتفظ بالصورة القديمة لو لا يوجد ملف جديد، ويستبدل المسار لو يوجد، لكنه لا يمسح القديم من filesystem (`fuel-logs.controller.js:43-61`). `uploadUserImage` يكتب `profileImage = req.file.path` مباشرة بلا حذف (`user.controller.js:248-261`).

---

## 7. Socket.IO

### 7.1 الربط مع Express

Socket.IO يعمل على نفس HTTP server:

```js
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, { cors: { origin: true, credentials: true } });
app.set("io", io);
```

المصدر `server.js:30-36,84`. controllers ترسل notifications عبر `req.app.get("io")`.

### 7.2 Socket authentication

`registerChatSocket(io)` يستدعي `io.use(authenticateSocket)` (`src/sockets/chat.socket.js:42-44`). `authenticateSocket` يأخذ token من `socket.handshake.auth.token` فقط، يفكه بنفس `resolveAuthenticatedUserFromToken`، ثم يضع `socket.user` ويدخل room `user:{user.id}` (`chat.socket.js:22-39`).

بما أن `registerTrackingSocket(io)` يستدعى بعد `registerChatSocket(io)` في `server.js:85-86`، فإن middleware الخاص بالشات يصبح global على `io` كله، وبالتالي tracking socket يعتمد على وجود `socket.user`. لو تغير ترتيب التسجيل أو أزيل chat socket، tracking socket سيتكسر لأنه لا يملك auth middleware مستقل (`tracking.socket.js:56-60`).

### 7.3 Events

| Event | من يرسله | من يستقبله | Payload/Behavior |
|---|---|---|---|
| `join_chat` | client | server | payload `{ chatId }`. server يتحقق من participant ثم يدخل room `chat:{id}` ويرجع callback success (`chat.socket.js:46-63`). |
| `send_message` | client | server | إما `{ chatId, body, attachmentUrl }` أو `{ receiverId, body, attachment, branchId }`. ينشئ message/direct message، يرسل `new_message`, notification, activity log، ويرجع callback (`chat.socket.js:65-103`). |
| `mark_read` | client | server | إما `{ chatId, messageIds? }` أو `{ messageId }`. يحدث read state ويرسل `messages_read` (`chat.socket.js:105-141`). |
| `new_message` | server | rooms | chat: `chat:{id}`, `user:{supervisorId}`, `user:{delegateId}`. direct: `user:{receiverId}`, `user:{senderId}` (`chat.service.js:195-210`). |
| `messages_read` | server | rooms | chat room + user rooms، أو direct sender/receiver rooms (`chat.service.js:355-385`). |
| `delegate_location_update` | client | server | payload `{ latitude, longitude, accuracy?, speed?, batteryLevel?, recordedAt? }`. server يتحقق أن role rep/delegate، يحفظ location، يرسل `delegate_location_updated`, يسجل activity (`tracking.socket.js:65-103`). |
| `delegate_location_updated` | server | rooms | rooms: `tracking:all`, `user:{delegateId}`, `branch:{branchId}:tracking`, وsupervisor user rooms (`tracking.service.js:253-271`). |
| `tracking_error` | server | socket | عند فشل join tracking rooms وقت connection (`tracking.socket.js:57-63`). |
| `new_notification` | server | `user:{userId}` | notification row كامل عند `notifyUser` (`notification.service.js:23`). |

### 7.4 Rooms

- `user:{id}`: ينضم له كل socket authenticated.
- `chat:{id}`: عند `join_chat`.
- `tracking:all`: admins.
- `branch:{branchId}:tracking`: supervisors حسب scope.

---

## 8. المخاطر التقنية ونقاط الضعف الحالية

1. `JWT_SECRET` غيابه يؤدي 500 في auth، ولا يوجد fallback آمن. هذا جيد أنه لا يقبل توقيع بلا secret، لكنه يحتاج env إدارة واضحة.
2. لا يوجد global rate limiter. rate limiting موجود فقط لمسارات auth الحساسة.
3. `POST /api/v1/auth/login-test` public debug endpoint موجود في production route file، يرد body كما هو. يجب إزالته أو حمايته.
4. `src/server.js` entry قديم/بديل ولا يركب routes. وجوده قد يسبب ارتباك لو شغله أحد بدل `server.js`.
5. Socket tracking يعتمد ضمنيًا على chat socket auth middleware بسبب ترتيب التسجيل. الأفضل auth middleware مستقل أو مشترك صريح.
6. `sequelize.sync({ alter: true })` يعمل في non-production. ممتاز للتطوير، لكنه خطر لو `NODE_ENV` مضبوط خطأ على staging/production.
7. `sendEmail` يستخدم `tls.rejectUnauthorized: false`، ما يضعف تحقق TLS.
8. رفع الملفات لا يحذف الملفات القديمة عند الاستبدال؛ سيؤدي إلى orphan files.
9. multer fileFilter يعتمد على mimetype من العميل/الملف ولا يفحص magic bytes.
10. رسالة fileFilter تقول images/videos دائمًا حتى في routes image-only.
11. `fuel.approve` لا يتحقق أن الموافق supervisor فعلي لفرع المركبة؛ أي user يملك permission يقدر يعتمد أي fuel log.
12. handover issue notification يرسل للمشرفين فقط عند `hasIssue=true`; لا يوجد notification للمستلم أو للمالك السابق عند handover العادي.
13. `BranchUser(member)` historical لكن ما زال توجد associations `branches/users` عليه؛ وجود مصدرين للعضوية (`users.branchId` وBranchUser) قد يسبب لبس.
14. اختيار replacement primary supervisor يعتمد على `BranchUser.id ASC`، وهو افتراض ترتيبي قابل للجدل.
15. hard delete للمستخدم قد يفشل بسبب FK `RESTRICT` في مهام/عهَد/سجلات، ولا يوجد preflight friendly error.
16. response success shape ليس موحدًا تمامًا بين كل controllers: بعضها يرجع `data: null` وبعضها لا يرجع data، وبعضها length/meta.
17. error handler يطبع full SQL/error object دائمًا؛ جيد للتطوير لكنه حساس في production logs.
18. `xss` package موجود غير مستخدم مباشرة.
19. لا توجد tests حقيقية في `npm test`.
20. direct message routes تستخدم `chat.send` لكل شيء لأن لا توجد permission أدق؛ هذا مقبول حاليًا لكنه RBAC coarse-grained.
21. dashboard summary authenticated فقط، بدون permission. لو البيانات حساسة، يحتاج permission مثل `dashboard.view` أو `reports.view`.
22. `reports.view` seeded لكن لا توجد reports routes.

---

## 9. أسئلة مفتوحة

1. هل `POST /api/v1/auth/login-test` مطلوب فعلًا أم endpoint debug يجب حذفه؟
2. هل dashboard summary يجب أن يكون لأي authenticated user أم لصلاحية إدارية؟
3. هل approving fuel logs يجب أن يقيد بمشرفي فرع المركبة فقط، أم permission global مقصودة؟
4. هل `BranchUser(member)` مطلوب كتاريخ فقط؟ لو نعم، هل ينبغي إخفاء associations التي توحي أنه source of truth؟
5. هل hard delete للمستخدم مطلوب في الإنتاج، أم الأفضل تعطيله لتجنب FK failures وفقدان audit history؟
6. هل المطلوب تنظيف الملفات القديمة عند رفع صورة/receipt جديدة؟
7. هل tracking socket يجب أن يملك auth middleware مستقل بدل الاعتماد على chat socket registration order؟
8. هل `VehicleAssignment` deprecated سيظل exposed read-only، أم مطلوب migration كاملة إلى `Custody + VehicleHandover`؟
9. هل `tasks.delete` و`notifications.*` و`dashboard.view` permissions يجب إضافتها بدل التعليقات الحالية "Judgment call"؟
10. هل `sequelize.sync({ alter: true })` مقصود في كل non-production environments، أم يجب حصره على local development فقط؟
