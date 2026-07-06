# FRONTEND_STRUCTURE.md

توثيق بنية وتنظيم مشروع الفرونت اند الحالي قبل ربط أو تعديل أي Endpoints.

مصدر هذا الملف هو قراءة فعلية من الكود الموجود الآن في `C:\Users\Ahmed Hossam\Desktop\New folder\masar-field-pilot`.

## 1. شجرة الملفات الكاملة

تم تنفيذ أمر فعلي لجلب كل الملفات مع استبعاد `node_modules`, `.git`, `dist`, `.vite`, `.output`:

```powershell
Get-ChildItem -Recurse -File -Force |
  Where-Object { $_.FullName -notmatch '\\(node_modules|\.git|dist|\.vite|\.output)(\\|$)' } |
  ForEach-Object { Resolve-Path -Relative $_.FullName } |
  Sort-Object
```

الناتج الكامل:

```text
.\AGENTS.md
.\bun.lock
.\bunfig.toml
.\components.json
.\eslint.config.js
.\LOVABLE_PROJECT_AUDIT.md
.\package.json
.\package-lock.json
.\public\favicon.ico
.\src\components\app-sidebar.tsx
.\src\components\module-page.tsx
.\src\components\module-stub.tsx
.\src\components\top-bar.tsx
.\src\components\ui\accordion.tsx
.\src\components\ui\alert.tsx
.\src\components\ui\alert-dialog.tsx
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
.\src\components\ui\input.tsx
.\src\components\ui\input-otp.tsx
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
.\src\components\ui\toggle.tsx
.\src\components\ui\toggle-group.tsx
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
.\src\router.tsx
.\src\routes\__root.tsx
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
.\src\routes\index.tsx
.\src\routes\README.md
.\src\routeTree.gen.ts
.\src\server.ts
.\src\start.ts
.\src\styles.css
.\tsconfig.json
.\vite.config.ts
.env.local
.gitignore
.lovable\project.json
.prettierignore
.prettierrc
.wrangler\deploy\config.json
```

## 2. نظام التوجيه (Routing)

نظام التوجيه المستخدم فعليًا هو TanStack Router / TanStack Start file-based routing.

الدليل من `package.json`:

- `@tanstack/react-router`
- `@tanstack/react-start`
- `@tanstack/router-plugin`

الدليل من `src/routes/README.md`:

- الملف يقول صراحة إن TanStack Start يستخدم file-based routing.
- `src/routeTree.gen.ts` يتم توليده تلقائيًا ولا يتم تعديله يدويًا.
- لا يوجد `src/pages`.

الدليل من `src/router.tsx`:

```ts
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

const router = createRouter({
  routeTree,
  context: { queryClient },
  scrollRestoration: true,
  defaultPreloadStaleTime: 0,
});
```

إزاي بيتعرّف route جديد؟

- يتم إنشاء ملف `.tsx` داخل `src/routes`.
- كل ملف يصدّر `Route` باستخدام `createFileRoute("...")`.
- `src/routeTree.gen.ts` يستورد ملفات الـ routes ويضيفها للشجرة تلقائيًا.
- لا يوجد ملف تسجيل routes يدوي مركزي غير الملف المولد `src/routeTree.gen.ts`.

مثال حقيقي من المشروع: `src/routes/_app.tasks.tsx`

```ts
import { createFileRoute } from "@tanstack/react-router";
import { ResourcePage } from "@/components/module-page";
import { tasksApi } from "@/lib/api";

export const Route = createFileRoute("/_app/tasks")({
  component: TasksPage,
});
```

هذا الملف مسجل في `src/routeTree.gen.ts` بهذا الشكل:

```ts
import { Route as AppTasksRouteImport } from './routes/_app.tasks'

const AppTasksRoute = AppTasksRouteImport.update({
  id: '/tasks',
  path: '/tasks',
  getParentRoute: () => AppRoute,
} as any)
```

معناه العملي:

- الملف الفعلي هو `src/routes/_app.tasks.tsx`.
- route الداخلي هو `/_app/tasks`.
- الـ URL النهائي للمستخدم هو `/tasks`.
- parent layout هو `src/routes/_app.tsx`.

ملحوظة مهمة عن الأسماء:

- فعليًا المشروع يستخدم ملفات مثل `_app.tasks.tsx`, `_app.tasks.$id.tsx`, `_app.vehicles.tsx`.
- ملفات التفاصيل الديناميكية تستخدم `$id` في اسم الملف، مثل `src/routes/_app.tasks.$id.tsx`.
- في PowerShell يجب قراءة هذه الملفات بـ `-LiteralPath` لأن `$id` قد يتم تفسيره كمتغير.

## 3. طبقة الـ API (API Layer)

ملف الـ API client الحقيقي:

```text
src/lib/api.ts
```

المسار الكامل:

```text
C:\Users\Ahmed Hossam\Desktop\New folder\masar-field-pilot\src\lib\api.ts
```

تحديد الـ base URL:

```ts
const BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ??
  "http://localhost:5000/api/v1";
```

اسم env variable الفعلي:

```text
VITE_API_BASE_URL
```

قيمة `.env.local` الحالية:

```text
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

إضافة Authorization header:

```ts
const TOKEN_KEY = "masar_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

if (auth) {
  const token = getToken();
  if (token) finalHeaders["Authorization"] = `Bearer ${token}`;
}
```

يعني التوكن محفوظ في:

```text
window.localStorage["masar_token"]
```

والـ Authorization header يضاف تلقائيًا لكل request إلا لو تم تمرير:

```ts
auth: false
```

هل يوجد ملف واحد مركزي لكل endpoints؟

نعم. الموجود فعليًا هو ملف مركزي واحد:

```text
src/lib/api.ts
```

داخله exports لكل module:

```ts
export const tasksApi = {
  list: (query?: Query) => api('/tasks', { query }),
  create: (data: any) => api('/tasks', { method: 'POST', body: data }),
  get: (id: string | number) => api(`/tasks/${id}`),
  update: (id: string | number, data: any) => api(`/tasks/${id}`, { method: 'PATCH', body: data }),
  updateStatus: (id: string | number, status: string, note?: string) =>
    api(`/tasks/${id}/status`, { method: 'PATCH', body: { status, note } }),
  reassign: (id: string | number, assignedToId: number) => api(`/tasks/${id}/reassign`, { method: 'PATCH', body: { assignedToId } }),
  addComment: (id: string | number, comment: string, attachment?: string) =>
    api(`/tasks/${id}/comments`, { method: 'POST', body: { comment, attachment } }),
  updateComment: (taskId: string | number, commentId: string | number, data: any) =>
    api(`/tasks/${taskId}/comments/${commentId}`, { method: 'PATCH', body: data }),
  deleteComment: (taskId: string | number, commentId: string | number) =>
    api(`/tasks/${taskId}/comments/${commentId}`, { method: 'DELETE' }),
  cancel: (id: string | number) => api(`/tasks/${id}/cancel`, { method: 'PATCH', body: {} }),
  delete: (id: string | number) => api(`/tasks/${id}`, { method: 'DELETE' }),
};
```

لا يوجد حاليًا مجلد مثل:

```text
src/api
src/services
src/modules/*/api.ts
```

types/interfaces للـ response موجودة في:

```text
src/lib/types.ts
```

أمثلة فعلية:

- `ApiResponse<T>`
- `ListResponse<T>`
- `User`
- `Role`
- `Permission`
- `Branch`
- `Organization`
- `Task`
- `Vehicle`
- `FuelLog`
- `Asset`
- `TrackingLocation`
- `RouteHistory`
- `ChatConversation`
- `ChatMessage`
- `Notification`
- `AuditLog`

لكن ملاحظة مهمة: أغلب route files تستخدم `any` عند التعامل مع responses، ولا تستخدم هذه interfaces بشكل صارم داخل الشاشات الحالية.

## 4. تنظيم كل Module

لا يوجد تنظيم modules كمجلدات منفصلة. التنظيم الحالي فعليًا كالتالي:

- Route files داخل `src/routes`.
- API calls كلها داخل `src/lib/api.ts`.
- Types كلها داخل `src/lib/types.ts`.
- UI مشترك داخل `src/components/module-page.tsx` أو UI custom داخل ملف الـ route نفسه.

| Module | مسار ملف الـ Route | مسار ملف الـ API calls | مسار الـ Types | مكونات UI فرعية مرتبطة بيه |
| --- | --- | --- | --- | --- |
| Assets | `src/routes/_app.assets.tsx`, `src/routes/_app.assets.$id.tsx` | `src/lib/api.ts` داخل `assetsApi` | `src/lib/types.ts` فيه `Asset` | `ResourcePage`, `ResourceDetailPage`, `Button`, `Input`, `Label` |
| Audit | `src/routes/_app.audit.tsx` | `src/lib/api.ts` داخل `auditApi` | `src/lib/types.ts` فيه `AuditLog` | `ResourcePage` |
| Branches | `src/routes/_app.branches.tsx`, `src/routes/_app.branches.$id.tsx` | `src/lib/api.ts` داخل `branchesApi` | `src/lib/types.ts` فيه `Branch` | `ResourcePage`, custom `UserTable`, custom `AddUserForm`, `Button`, `Input`, `Label` |
| Chat | `src/routes/_app.chat.tsx`, `src/routes/_app.chat.$id.tsx` | `src/lib/api.ts` داخل `chatApi` | `src/lib/types.ts` فيه `ChatConversation`, `ChatMessage` | custom tables/forms داخل route، `Button`, `Input`, `Label`, helpers `asArray`, `valueAt` |
| Fuel | `src/routes/_app.fuel.tsx`, `src/routes/_app.fuel.$id.tsx` | `src/lib/api.ts` داخل `fuelApi` | `src/lib/types.ts` فيه `FuelLog` | custom upload/form/table داخل route، `ResourceDetailPage`, `Button`, `Input`, `Label` |
| Notifications | `src/routes/_app.notifications.tsx` | `src/lib/api.ts` داخل `notificationsApi` | `src/lib/types.ts` فيه `Notification` | custom table/filter داخل route، `Button`, `Label`, helpers `asArray`, `valueAt` |
| Organization | `src/routes/_app.organization.tsx` | `src/lib/api.ts` داخل `organizationApi` | `src/lib/types.ts` فيه `Organization` | custom profile/form داخل route، `Button`, `Input`, `Label`, helper `valueAt` |
| Roles | `src/routes/_app.roles.tsx`, `src/routes/_app.roles.$id.tsx` | `src/lib/api.ts` داخل `rolesApi` و `permissionsApi` | `src/lib/types.ts` فيه `Role`, `Permission` | custom roles/permissions tables/forms، `Button`, `Input`, `Label`, helpers `asArray`, `valueAt` |
| Supervisor Delegates | `src/routes/_app.supervisor-delegates.tsx`, `src/routes/_app.supervisor-delegates.$id.tsx` | `src/lib/api.ts` داخل `supervisorDelegatesApi` | لا يوجد type مخصص باسم SupervisorDelegate في `src/lib/types.ts` | custom table/forms داخل route، `ResourceDetailPage`, `Button`, `Input`, `Label`, helpers `asArray`, `valueAt` |
| Tracking | `src/routes/_app.tracking.tsx` | `src/lib/api.ts` داخل `trackingApi` | `src/lib/types.ts` فيه `TrackingLocation`, `RouteHistory` | custom tracking tables/forms داخل route، `Button`, `Input`, `Label`, helpers `asArray`, `firstRecord`, `valueAt` |
| Tasks | `src/routes/_app.tasks.tsx`, `src/routes/_app.tasks.$id.tsx` | `src/lib/api.ts` داخل `tasksApi` | `src/lib/types.ts` فيه `Task`, `TaskComment`, `TaskUpdate`, `TaskStatus`, `TaskPriority` | `ResourcePage`, custom comments form/table في detail، `Button`, `Input`, `Label`, helpers `firstRecord`, `valueAt` |
| Users | `src/routes/_app.users.tsx`, `src/routes/_app.users.$id.tsx` | `src/lib/api.ts` داخل `usersApi` | `src/lib/types.ts` فيه `User`, `UserRole` | `ResourcePage`, custom profile image upload/detail page، `Button`, `Input`, `Label`, helpers `asArray`, `valueAt` |
| Vehicles | `src/routes/_app.vehicles.tsx`, `src/routes/_app.vehicles.$id.tsx` | `src/lib/api.ts` داخل `vehiclesApi` | `src/lib/types.ts` فيه `Vehicle`, `VehicleHandover` | `ResourcePage`, custom detail/forms/tables، custom `DataTable`, `Button`, `Input`, `Label`, helpers `asArray`, `valueAt` |

## 5. إزاي أضيف/أعدّل Endpoint دلوقتي؟

الخطوات الحالية بناءً على بنية المشروع الفعلية:

1. افتح ملف API المركزي:

```text
src/lib/api.ts
```

2. اختار object الخاص بالموديول. مثال Tasks:

```ts
export const tasksApi = {
  list: (query?: Query) => api('/tasks', { query }),
  create: (data: any) => api('/tasks', { method: 'POST', body: data }),
  get: (id: string | number) => api(`/tasks/${id}`),
  update: (id: string | number, data: any) => api(`/tasks/${id}`, { method: 'PATCH', body: data }),
  updateStatus: (id: string | number, status: string, note?: string) =>
    api(`/tasks/${id}/status`, { method: 'PATCH', body: { status, note } }),
  reassign: (id: string | number, assignedToId: number) => api(`/tasks/${id}/reassign`, { method: 'PATCH', body: { assignedToId } }),
  addComment: (id: string | number, comment: string, attachment?: string) =>
    api(`/tasks/${id}/comments`, { method: 'POST', body: { comment, attachment } }),
  updateComment: (taskId: string | number, commentId: string | number, data: any) =>
    api(`/tasks/${taskId}/comments/${commentId}`, { method: 'PATCH', body: data }),
  deleteComment: (taskId: string | number, commentId: string | number) =>
    api(`/tasks/${taskId}/comments/${commentId}`, { method: 'DELETE' }),
  cancel: (id: string | number) => api(`/tasks/${id}/cancel`, { method: 'PATCH', body: {} }),
  delete: (id: string | number) => api(`/tasks/${id}`, { method: 'DELETE' }),
};
```

3. لو عايز تضيف endpoint جديد لنفس الموديول بعد استلام ملف endpoints الرسمي، أضفه داخل نفس object وبنفس أسلوب الدوال الموجودة. لا يوجد مثال لمسار جديد هنا حتى لا يتم اختراع endpoint غير موجود. الشكل الموجود فعليًا في Tasks هو:

```ts
export const tasksApi = {
  list: (query?: Query) => api('/tasks', { query }),
  get: (id: string | number) => api(`/tasks/${id}`),
  updateStatus: (id: string | number, status: string, note?: string) =>
    api(`/tasks/${id}/status`, { method: 'PATCH', body: { status, note } }),
  reassign: (id: string | number, assignedToId: number) =>
    api(`/tasks/${id}/reassign`, { method: 'PATCH', body: { assignedToId } }),
};
```

4. افتح route الذي سيستخدم هذا endpoint. لموديول Tasks:

```text
src/routes/_app.tasks.tsx
src/routes/_app.tasks.$id.tsx
```

5. استورد أو استخدم الدالة من `tasksApi`. مثال فعلي من `src/routes/_app.tasks.tsx`:

```ts
import { tasksApi } from "@/lib/api";

<ResourcePage
  title="Tasks"
  load={tasksApi.list}
  create={tasksApi.create}
  update={tasksApi.update}
  detailBasePath="/tasks"
/>
```

6. لو endpoint يخص صفحة التفاصيل، أضفه غالبًا في:

```text
src/routes/_app.tasks.$id.tsx
```

مثال فعلي موجود الآن في صفحة تفاصيل المهمة:

```ts
await tasksApi.addComment(id, comment, attachment);
await tasksApi.updateComment(id, editingComment.id, { comment, attachment });
await tasksApi.deleteComment(id, commentId);
```

7. لو الـ response يحتاج type جديد أو تعديل type موجود، المكان الحالي هو:

```text
src/lib/types.ts
```

لكن الكود الحالي في route files غالبًا يستخدم `any`، فإضافة type لن تطبق تلقائيًا إلا لو تم تعديل استدعاءات API أو state typing لاستخدامه.

ملاحظات مهمة قبل أي تعديل endpoint:

- الـ helper `api()` يفك envelope تلقائيًا إذا وجد `data` أو `error`.
- أي request افتراضيًا يستخدم auth ويضيف Bearer token.
- للـ public endpoints مثل login يتم تمرير `auth: false`.
- للـ query params استخدم:

```ts
api('/tasks', { query })
```

- للـ JSON body استخدم:

```ts
api('/tasks', { method: 'POST', body: data })
```

- للـ FormData مرر `FormData` مباشرة. `api()` لن يضع `Content-Type: application/json` في حالة `FormData`.

## 6. الحالة الحالية الصادقة

المصدر الأساسي لحالة الاختبار المعروفة هو `LOVABLE_PROJECT_AUDIT.md` الموجود فعليًا في المشروع. تم فتحه بترميز UTF-8 وقراءة جدول جرد الـ 13 module.

| Module | هل الملف موجود فعليًا؟ | هل بيستخدم API حقيقي ولا لسه mock/hardcoded؟ | آخر حالة اختبار فعلي معروفة من `LOVABLE_PROJECT_AUDIT.md` |
| --- | --- | --- | --- |
| Assets | نعم: `src/routes/_app.assets.tsx`, `src/routes/_app.assets.$id.tsx` | API حقيقي عبر `assetsApi` في `src/lib/api.ts` | GET فعلي، لكن يرجع خطأ 500 بسبب مشكلة read-only query في الباك اند. Create/Edit/Delete مبرمجة في الواجهة لكنها تفشل بسبب 500. |
| Audit | نعم: `src/routes/_app.audit.tsx` | API حقيقي عبر `auditApi` | GET فعلي، لكن يرجع خطأ 500 بسبب مشكلة read-only query في الباك اند. شاشة قراءة فقط. |
| Branches | نعم: `src/routes/_app.branches.tsx`, `src/routes/_app.branches.$id.tsx` | API حقيقي عبر `branchesApi` | GET فعلي ناجح 200 ويرجع مصفوفة الفروع من Seeder. Create/Edit مبرمجة وتعمل حسب audit. |
| Chat | نعم: `src/routes/_app.chat.tsx`, `src/routes/_app.chat.$id.tsx` | API حقيقي عبر `chatApi` | GET فعلي ناجح 200 ويرجع المحادثات الحقيقية. إرسال وقراءة الرسائل مبرمجة وتعمل حسب audit. |
| Fuel | نعم: `src/routes/_app.fuel.tsx`, `src/routes/_app.fuel.$id.tsx` | API حقيقي عبر `fuelApi` | GET فعلي، لكن يرجع خطأ 500 بسبب مشكلة read-only query في الباك اند. Create/Edit/Delete مبرمجة لكنها تفشل بسبب 500. |
| Notifications | نعم: `src/routes/_app.notifications.tsx` | API حقيقي عبر `notificationsApi` | GET فعلي، لكن يرجع خطأ 500 بسبب مشكلة read-only query في الباك اند. |
| Organization | نعم: `src/routes/_app.organization.tsx` | API حقيقي عبر `organizationApi` | GET فعلي ناجح 200 ويرجع بيانات المؤسسة الحقيقية. تحديث البيانات يعمل بنجاح حسب audit. |
| Roles | نعم: `src/routes/_app.roles.tsx`, `src/routes/_app.roles.$id.tsx` | API حقيقي عبر `rolesApi` و `permissionsApi` | GET فعلي، لكن يرجع خطأ 500 بسبب مشكلة read-only query في الباك اند. Create/Edit/Delete مبرمجة لكنها تفشل بسبب 500. |
| Supervisor Delegates | نعم: `src/routes/_app.supervisor-delegates.tsx`, `src/routes/_app.supervisor-delegates.$id.tsx` | API حقيقي عبر `supervisorDelegatesApi` | GET فعلي، لكن يرجع خطأ 500 بسبب مشكلة read-only query في الباك اند. Create/Edit/Delete مبرمجة لكنها تفشل بسبب 500. |
| Tracking | نعم: `src/routes/_app.tracking.tsx` | API حقيقي عبر `trackingApi` | GET فعلي ناجح 200 ويرجع مواقع المندوبين الحقيقية. مبرمجة وتعمل حسب audit. |
| Tasks | نعم: `src/routes/_app.tasks.tsx`, `src/routes/_app.tasks.$id.tsx` | API حقيقي عبر `tasksApi` | GET فعلي، لكن يرجع خطأ 500 بسبب مشكلة read-only query في الباك اند. Create/Edit/Delete مبرمجة لكنها تفشل بسبب 500. |
| Users | نعم: `src/routes/_app.users.tsx`, `src/routes/_app.users.$id.tsx` | API حقيقي عبر `usersApi` | GET فعلي، لكن يرجع خطأ 500 بسبب مشكلة read-only query في الباك اند. Create/Edit/Delete مبرمجة لكنها تفشل بسبب 500. |
| Vehicles | نعم: `src/routes/_app.vehicles.tsx`, `src/routes/_app.vehicles.$id.tsx` | API حقيقي عبر `vehiclesApi` | GET فعلي، لكن يرجع خطأ 500 بسبب مشكلة read-only query في الباك اند. Create/Edit/Delete مبرمجة لكنها تفشل بسبب 500. |

ملخص صادق:

- المشروع ليس mock-only.
- معظم الموديولات مربوطة فعليًا بـ `src/lib/api.ts`.
- لا يوجد API layer منفصل لكل module.
- لا يوجد types منفصلة لكل module؛ الموجود ملف types مركزي واحد.
- بعض UI مكتوب generic عبر `ResourcePage`.
- بعض UI مكتوب custom داخل route نفسه، خصوصًا Chat, Fuel, Tracking, Roles, Organization, Notifications وصفحات التفاصيل.
- آخر audit معروف يقول إن المشكلة الرئيسية في عدة modules ليست عدم وجود API في الفرونت، بل أخطاء 500 من الباك اند بسبب read-only query.
