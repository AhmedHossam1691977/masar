# 📋 masar-backend — جرد كامل للجداول (Models) والـ Controllers

> **تم إنشاء هذا الملف تلقائيًا بفحص الكود الفعلي** — لا يوجد أي افتراض أو اختراع.
> آخر تحديث: 2026-07-04

---

# القسم الأول: كل الجداول (Models)

مجلد الـ Models: `database/models/`
عدد الملفات: 31 ملف (30 model + 1 index.js للتجميع والعلاقات)

---

### 1. User (الجدول في قاعدة البيانات: `users`)

**الملف:** `database/models/user.model.js`

**الغرض:** يمثل مستخدمي النظام (مشرفين، مندوبين، مدراء، إلخ). يحتوي على بيانات الحساب والمصادقة وحالة المستخدم.

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| name | STRING | ✅ | — | len [1,255] |
| email | STRING | ❌ | — | unique, isEmail |
| password | STRING | ✅ | — | يتم تشفيره بـ bcrypt |
| phone | STRING | ❌ | — | unique |
| nationalId | STRING | ❌ | — | field: national_id |
| profileImage | STRING | ❌ | — | field: profile_image |
| roleId | INTEGER | ❌ | — | FK → roles.id, ON DELETE SET NULL |
| branchId | INTEGER | ❌ | — | FK → branches.id, ON DELETE SET NULL |
| status | ENUM | ✅ | 'active' | values: active, inactive, suspended |
| isActive | BOOLEAN | ✅ | true | field: is_active |
| isBlocked | BOOLEAN | ✅ | false | field: is_blocked |
| isDeleted | BOOLEAN | ✅ | false | field: is_deleted (soft delete) |
| resetCode | STRING | ❌ | — | field: reset_code |
| passwordResetTokenExpire | DATE | ❌ | — | field: password_reset_token_expire |
| passwordChangedAt | DATE | ❌ | — | field: password_changed_at |
| lastLoginAt | DATE | ❌ | — | field: last_login_at |
| tokenVersion | INTEGER | ✅ | 0 | field: token_version (JWT invalidation) |
| forceResetPassword | BOOLEAN | ✅ | false | field: force_reset_password |
| createdAt | DATE | ✅ | — | timestamps: true |
| updatedAt | DATE | ✅ | — | timestamps: true |

**العلاقات (Associations):**
- `belongsTo` Role → FK: roleId, as: "roleDetails"
- `belongsTo` Branch → FK: branchId, as: "directBranch"
- `belongsToMany` Branch (through BranchUser, scope: MEMBER) → as: "branches"
- `belongsToMany` Branch (through BranchUser, scope: SUPERVISOR) → as: "supervisedBranches"
- `hasMany` Branch → FK: supervisorId, as: "primarySupervisedBranches"
- `belongsToMany` User (through SupervisorDelegate) → FK: supervisorId, as: "delegates"
- `belongsToMany` User (through SupervisorDelegate) → FK: delegateId, as: "supervisors"
- `hasMany` Task → FK: assignedById, as: "assignedTasks"
- `hasMany` Task → FK: assignedToId, as: "receivedTasks"
- `hasMany` Chat → FK: supervisorId, as: "supervisorChats"
- `hasMany` Chat → FK: delegateId, as: "delegateChats"
- `hasMany` Message → FK: senderId, as: "sentMessages"
- `hasMany` Message → FK: receiverId, as: "receivedMessages"
- `hasMany` VehicleAssignment → FK: delegateId, as: "vehicleAssignments"
- `hasMany` AssetAssignment → FK: userId, as: "assetAssignments"
- `hasMany` Custody → FK: custodianId, as: "custodies"
- `hasMany` Custody → FK: assignedBy, as: "assignedCustodies"
- `hasMany` RepLocation → FK: userId, as: "repLocations"
- `hasMany` DelegateLocation → FK: delegateId, as: "locations"
- `hasMany` Route → FK: delegateId, as: "routes"
- `hasMany` Route → FK: userId, as: "repRoutes"
- `hasMany` FuelLog → FK: delegateId, as: "fuelLogs"
- `hasMany` FuelLog → FK: userId, as: "submittedFuelLogs"
- `hasMany` VehicleHandover → FK: handedOverById, as: "givenVehicleHandovers"
- `hasMany` VehicleHandover → FK: custodianId, as: "receivedVehicleHandovers"
- `hasMany` Notification → FK: userId, as: "notifications"
- `hasMany` AuditLog → FK: actorId, as: "auditLogs"
- `hasMany` ActivityLog → FK: userId, as: "activityLogs"

**Hooks:**
- `beforeCreate`: يشفر الـ password بـ bcrypt (salt 8)
- `beforeUpdate`: إذا تغير الـ password يشفره ويحدث passwordChangedAt

---

### 2. Role (الجدول في قاعدة البيانات: `roles`)

**الملف:** `database/models/role.model.js`

**الغرض:** يمثل الأدوار في النظام (admin, supervisor, delegate, rep...). يُستخدم في نظام RBAC.

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| name | STRING | ✅ | — | len [1,100] |
| slug | STRING | ❌ | — | unique, len [1,50] |
| description | TEXT | ❌ | — | |
| isActive | BOOLEAN | ❌ | true | field: "isActive" |
| isSystem | BOOLEAN | ❌ | false | field: is_system |
| createdAt | DATE | ✅ | — | |
| updatedAt | DATE | ✅ | — | |

**العلاقات (Associations):**
- `hasMany` User → FK: roleId, as: "users"
- `belongsToMany` Permission (through RolePermission) → as: "permissions"

**Hooks:** لا يوجد

---

### 3. Permission (الجدول في قاعدة البيانات: `permissions`)

**الملف:** `database/models/Permission.js`

**الغرض:** يمثل الصلاحيات الفردية في النظام (مثل users.view, tasks.create). تُربط بالأدوار عبر RolePermission.

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| name | STRING | ✅ | — | unique, len [1,150] |
| key | STRING | ❌ | — | unique, len [1,100] |
| description | STRING | ❌ | — | |
| module | STRING | ❌ | — | |
| isActive | BOOLEAN | ❌ | true | |

**العلاقات (Associations):**
- `belongsToMany` Role (through RolePermission) → as: "roles"

**Hooks:** لا يوجد

---

### 4. RolePermission (الجدول في قاعدة البيانات: `role_permissions`)

**الملف:** `database/models/RolePermission.js`

**الغرض:** جدول وسيط (junction table) يربط بين الأدوار والصلاحيات (many-to-many).

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| roleId | INTEGER | ✅ | — | FK → roles.id, ON DELETE CASCADE |
| permissionId | INTEGER | ✅ | — | FK → permissions.id, ON DELETE CASCADE |

**Indexes:** unique: [role_id, permission_id]

**العلاقات (Associations):**
- `belongsTo` Role → FK: roleId, as: "role"
- `belongsTo` Permission → FK: permissionId, as: "permission"

**Hooks:** لا يوجد

---

### 5. Organization (الجدول في قاعدة البيانات: `organizations`)

**الملف:** `database/models/Organization.js`

**الغرض:** بيانات المؤسسة/الشركة الأم (اسم، رقم ضريبي، سجل تجاري). يُفترض وجود مؤسسة واحدة.

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| sectionName | STRING | ✅ | "بيانات المؤسسة" | field: section_name |
| name | STRING | ✅ | — | len [1,255] |
| taxNumber | STRING | ❌ | — | unique, field: tax_number |
| commercialRegister | STRING | ❌ | — | unique, field: commercial_register |
| status | ENUM | ✅ | 'active' | values: active, inactive |

**العلاقات (Associations):**
- `hasMany` Branch → FK: organizationId, as: "branches"

**Hooks:** لا يوجد

---

### 6. Branch (الجدول في قاعدة البيانات: `branches`)

**الملف:** `database/models/Branch.js`

**الغرض:** يمثل الفروع التابعة للمؤسسة. كل فرع له مشرفون وأعضاء.

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| name | STRING | ✅ | — | |
| code | STRING | ❌ | — | unique |
| address | STRING | ❌ | — | |
| phone | STRING | ❌ | — | |
| email | STRING | ❌ | — | isEmail |
| managerName | STRING | ❌ | — | field: manager_name |
| notes | TEXT | ❌ | — | |
| latitude | DECIMAL(10,8) | ❌ | — | |
| longitude | DECIMAL(11,8) | ❌ | — | |
| organizationId | INTEGER | ❌ | — | FK → organizations.id, ON DELETE SET NULL |
| supervisorId | INTEGER | ❌ | — | (primary supervisor shortcut) |
| status | ENUM | ❌ | 'active' | values: active, inactive |
| isActive | BOOLEAN | ❌ | true | |

**العلاقات (Associations):**
- `belongsTo` Organization → FK: organizationId, as: "organization"
- `belongsToMany` User (through BranchUser, scope: MEMBER) → as: "users"
- `belongsToMany` User (through BranchUser, scope: SUPERVISOR) → as: "supervisors"
- `belongsTo` User → FK: supervisorId, as: "primarySupervisor"
- `hasMany` User → FK: branchId, as: "directUsers"
- `hasMany` Task → FK: branchId, as: "tasks"
- `hasMany` Message → FK: branchId, as: "directMessages"
- `hasMany` Vehicle → FK: branchId, as: "vehicles"
- `hasMany` Asset → FK: branchId, as: "assets"

**Hooks:** لا يوجد

---

### 7. BranchUser (الجدول في قاعدة البيانات: `branch_users`)

**الملف:** `database/models/BranchUser.js`

**الغرض:** جدول وسيط يربط المستخدمين بالفروع مع نوع العلاقة (member أو supervisor). ملاحظة: صفوف member هي سجل تاريخي فقط؛ `users.branchId` هو المصدر الحي.

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| branchId | INTEGER | ✅ | — | FK → branches.id, ON DELETE CASCADE |
| userId | INTEGER | ✅ | — | FK → users.id, ON DELETE CASCADE |
| relationType | ENUM | ✅ | 'member' | values: member, supervisor |

**Indexes:** unique: [branch_id, user_id, relation_type]

**العلاقات (Associations):**
- `belongsTo` Branch → FK: branchId, as: "branch"
- `belongsTo` User → FK: userId, as: "user"

**Hooks:** لا يوجد

---

### 8. SupervisorDelegate (الجدول في قاعدة البيانات: `supervisor_delegates`)

**الملف:** `database/models/SupervisorDelegate.js`

**الغرض:** جدول وسيط يربط المشرفين بالمندوبين (many-to-many self-join على User).

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| supervisorId | INTEGER | ✅ | — | FK → users.id, ON DELETE CASCADE |
| delegateId | INTEGER | ✅ | — | FK → users.id, ON DELETE CASCADE |
| isActive | BOOLEAN | ❌ | true | |

**Indexes:** unique: [supervisor_id, delegate_id]

**العلاقات (Associations):**
- `belongsTo` User → FK: supervisorId, as: "supervisor"
- `belongsTo` User → FK: delegateId, as: "delegate"

**Hooks:** لا يوجد

---

### 9. Task (الجدول في قاعدة البيانات: `tasks`)

**الملف:** `database/models/Task.js`

**الغرض:** يمثل المهام المُسندة من مستخدم لآخر، مع حالة وأولوية وموقع.

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| title | STRING | ✅ | — | |
| description | TEXT | ❌ | — | |
| status | ENUM | ✅ | 'pending' | values: pending, in_progress, done, completed, cancelled |
| priority | ENUM | ✅ | 'medium' | values: low, medium, high, urgent |
| assignedById | INTEGER | ✅ | — | FK → users.id, ON DELETE RESTRICT |
| assignedToId | INTEGER | ✅ | — | FK → users.id, ON DELETE RESTRICT |
| branchId | INTEGER | ❌ | — | FK → branches.id, ON DELETE SET NULL |
| dueAt | DATE | ❌ | — | |
| dueDate | DATE | ❌ | — | field: due_date |
| completedAt | DATE | ❌ | — | |
| locationAddress | STRING | ❌ | — | |
| latitude | DECIMAL(10,8) | ❌ | — | |
| longitude | DECIMAL(11,8) | ❌ | — | |

**العلاقات (Associations):**
- `belongsTo` User → FK: assignedById, as: "assignedBy"
- `belongsTo` User → FK: assignedToId, as: "assignedTo"
- `belongsTo` Branch → FK: branchId, as: "branch"
- `hasMany` TaskUpdate → FK: taskId, as: "updates"
- `hasMany` TaskComment → FK: taskId, as: "comments"
- `hasMany` Route → FK: taskId, as: "routes"

**Hooks:** لا يوجد

---

### 10. TaskUpdate (الجدول في قاعدة البيانات: `task_updates`)

**الملف:** `database/models/TaskUpdate.js`

**الغرض:** يسجل تحديثات الحالة على المهمة (status change log).

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| taskId | INTEGER | ✅ | — | FK → tasks.id, ON DELETE CASCADE |
| userId | INTEGER | ✅ | — | FK → users.id, ON DELETE RESTRICT |
| status | ENUM | ❌ | — | values: pending, in_progress, done, cancelled |
| note | TEXT | ❌ | — | |
| attachmentUrl | STRING | ❌ | — | |

**العلاقات (Associations):**
- `belongsTo` Task → FK: taskId, as: "task"
- `belongsTo` User → FK: userId, as: "user"

**Hooks:** لا يوجد

---

### 11. TaskComment (الجدول في قاعدة البيانات: `task_comments`)

**الملف:** `database/models/TaskComment.js`

**الغرض:** تعليقات على المهام.

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| taskId | INTEGER | ✅ | — | FK → tasks.id, ON DELETE CASCADE |
| userId | INTEGER | ✅ | — | FK → users.id, ON DELETE RESTRICT |
| comment | TEXT | ✅ | — | |
| attachment | STRING | ❌ | — | |

**ملاحظة:** `updatedAt: false` — لا يوجد حقل تحديث.

**العلاقات (Associations):**
- `belongsTo` Task → FK: taskId, as: "task"
- `belongsTo` User → FK: userId, as: "user"

**Hooks:** لا يوجد

---

### 12. Chat (الجدول في قاعدة البيانات: `chats`)

**الملف:** `database/models/Chat.js`

**الغرض:** يمثل محادثة بين مشرف ومندوب (one-to-one chat room).

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| supervisorId | INTEGER | ✅ | — | FK → users.id, ON DELETE CASCADE |
| delegateId | INTEGER | ✅ | — | FK → users.id, ON DELETE CASCADE |
| lastMessageAt | DATE | ❌ | — | |
| isActive | BOOLEAN | ❌ | true | |

**Indexes:** unique: [supervisor_id, delegate_id]

**العلاقات (Associations):**
- `belongsTo` User → FK: supervisorId, as: "supervisor"
- `belongsTo` User → FK: delegateId, as: "delegate"
- `hasMany` ChatMessage → FK: chatId, as: "messages"

**Hooks:** لا يوجد

---

### 13. ChatMessage (الجدول في قاعدة البيانات: `chat_messages`)

**الملف:** `database/models/ChatMessage.js`

**الغرض:** رسائل داخل محادثة Chat.

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| chatId | INTEGER | ✅ | — | FK → chats.id, ON DELETE CASCADE |
| senderId | INTEGER | ✅ | — | FK → users.id, ON DELETE RESTRICT |
| message | TEXT | ✅ | — | |
| attachmentUrl | STRING | ❌ | — | |
| readAt | DATE | ❌ | — | |

**العلاقات (Associations):**
- `belongsTo` Chat → FK: chatId, as: "chat"
- `belongsTo` User → FK: senderId, as: "sender"

**Hooks:** لا يوجد

---

### 14. Message (الجدول في قاعدة البيانات: `messages`)

**الملف:** `database/models/Message.js`

**الغرض:** رسائل مباشرة بين مستخدمين (direct messages)، مختلفة عن ChatMessage.

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| branchId | INTEGER | ❌ | — | FK → branches.id, ON DELETE SET NULL |
| senderId | INTEGER | ✅ | — | FK → users.id, ON DELETE RESTRICT |
| receiverId | INTEGER | ✅ | — | FK → users.id, ON DELETE RESTRICT |
| body | TEXT | ❌ | — | |
| attachment | STRING | ❌ | — | |
| isRead | BOOLEAN | ❌ | false | |
| sentAt | DATE | ❌ | NOW | createdAt mapped to sentAt, updatedAt: false |

**العلاقات (Associations):**
- `belongsTo` Branch → FK: branchId, as: "branch"
- `belongsTo` User → FK: senderId, as: "sender"
- `belongsTo` User → FK: receiverId, as: "receiver"

**Hooks:** لا يوجد

---

### 15. Vehicle (الجدول في قاعدة البيانات: `vehicles`)

**الملف:** `database/models/Vehicle.js`

**الغرض:** يمثل المركبات في الأسطول.

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| plateNumber | STRING | ✅ | — | unique |
| brand | STRING | ❌ | — | |
| model | STRING | ❌ | — | |
| year | INTEGER | ❌ | — | |
| color | STRING | ❌ | — | |
| branchId | INTEGER | ❌ | — | FK → branches.id, ON DELETE SET NULL |
| status | ENUM | ❌ | 'available' | values: available, assigned, in_use, maintenance, inactive, out_of_service |
| currentOdometer | DECIMAL(12,2) | ❌ | — | |
| notes | TEXT | ❌ | — | |

**العلاقات (Associations):**
- `belongsTo` Branch → FK: branchId, as: "branch"
- `hasMany` VehicleAssignment → FK: vehicleId, as: "assignments"
- `hasMany` Route → FK: vehicleId, as: "routes"
- `hasMany` FuelLog → FK: vehicleId, as: "fuelLogs"
- `hasMany` VehicleCheck → FK: vehicleId, as: "checks"
- `hasMany` VehicleStatusLog → FK: vehicleId, as: "statusLogs"
- `hasMany` VehicleHandover → FK: vehicleId, as: "handovers"

**Hooks:** لا يوجد

---

### 16. VehicleAssignment (الجدول في قاعدة البيانات: `vehicle_assignments`)

**الملف:** `database/models/VehicleAssignment.js`

**الغرض:** ⚠️ **Deprecated** (2026-07-03) — تم استبداله بـ Custody + VehicleHandover. محفوظ للقراءة فقط (بيانات تاريخية).

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| vehicleId | INTEGER | ✅ | — | FK → vehicles.id, ON DELETE CASCADE |
| delegateId | INTEGER | ✅ | — | FK → users.id, ON DELETE CASCADE |
| assignedById | INTEGER | ❌ | — | FK → users.id, ON DELETE SET NULL |
| assignedAt | DATE | ❌ | NOW | |
| returnedAt | DATE | ❌ | — | |
| startOdometer | DECIMAL(12,2) | ❌ | — | |
| endOdometer | DECIMAL(12,2) | ❌ | — | |
| handoverNotes | TEXT | ❌ | — | |
| returnNotes | TEXT | ❌ | — | |

**العلاقات (Associations):**
- `belongsTo` Vehicle → FK: vehicleId, as: "vehicle"
- `belongsTo` User → FK: delegateId, as: "delegate"
- `belongsTo` User → FK: assignedById, as: "assignedBy"

**Hooks:** لا يوجد

---

### 17. VehicleCheck (الجدول في قاعدة البيانات: `vehicle_checks`)

**الملف:** `database/models/VehicleCheck.js`

**الغرض:** سجل فحوصات المركبات (odometer, fuel, condition).

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| vehicleId | INTEGER | ✅ | — | FK → vehicles.id, ON DELETE CASCADE |
| checkedById | INTEGER | ❌ | — | FK → users.id, ON DELETE SET NULL |
| odometer | DECIMAL(12,2) | ❌ | — | |
| fuelLevel | DECIMAL(5,2) | ❌ | — | |
| condition | ENUM | ❌ | 'good' | values: good, needs_maintenance, damaged |
| notes | TEXT | ❌ | — | |
| checkedAt | DATE | ❌ | NOW | |

**العلاقات (Associations):**
- `belongsTo` Vehicle → FK: vehicleId, as: "vehicle"
- `belongsTo` User → FK: checkedById, as: "checkedBy"

**Hooks:** لا يوجد

---

### 18. VehicleStatusLog (الجدول في قاعدة البيانات: `vehicle_status_logs`)

**الملف:** `database/models/VehicleStatusLog.js`

**الغرض:** سجل تغييرات حالة المركبة.

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| vehicleId | INTEGER | ✅ | — | FK → vehicles.id, ON DELETE CASCADE |
| status | ENUM | ✅ | — | values: available, in_use, maintenance, out_of_service |
| odometerReading | INTEGER UNSIGNED | ❌ | — | |
| reportedBy | INTEGER | ✅ | — | FK → users.id, ON DELETE RESTRICT |
| notes | TEXT | ❌ | — | |
| recordedAt | DATE | ❌ | NOW | createdAt mapped, updatedAt: false |

**العلاقات (Associations):**
- `belongsTo` Vehicle → FK: vehicleId, as: "vehicle"
- `belongsTo` User → FK: reportedBy, as: "reporter"

**Hooks:** لا يوجد

---

### 19. VehicleHandover (الجدول في قاعدة البيانات: `vehicle_handovers`)

**الملف:** `database/models/VehicleHandover.js`

**الغرض:** يسجل عمليات تسليم المركبة بين المستخدمين (النظام الحالي بدلاً من VehicleAssignment).

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| vehicleId | INTEGER | ✅ | — | FK → vehicles.id, ON DELETE CASCADE |
| custodyId | INTEGER | ❌ | — | FK → custodies.id, ON DELETE SET NULL |
| handedOverById | INTEGER | ✅ | — | FK → users.id, ON DELETE RESTRICT |
| custodianId | INTEGER | ✅ | — | FK → users.id, ON DELETE RESTRICT |
| handedOverAt | DATE | ✅ | NOW | |
| odometerReading | DECIMAL(12,2) | ✅ | — | |
| fuelLevel | DECIMAL(5,2) | ✅ | — | |
| receiverNotes | TEXT | ❌ | — | |
| hasIssue | BOOLEAN | ✅ | false | |

**العلاقات (Associations):**
- `belongsTo` Vehicle → FK: vehicleId, as: "vehicle"
- `belongsTo` Custody → FK: custodyId, as: "custody"
- `belongsTo` User → FK: handedOverById, as: "handedOverBy"
- `belongsTo` User → FK: custodianId, as: "custodian"

**Hooks:** لا يوجد

---

### 20. Custody (الجدول في قاعدة البيانات: `custodies`)

**الملف:** `database/models/Custody.js`

**الغرض:** يمثل عهدة (حيازة) عنصر (مركبة أو أصل) لمستخدم معين. النظام الحالي لتتبع من يحمل المركبة/الأصل.

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| custodianId | INTEGER | ✅ | — | FK → users.id, ON DELETE RESTRICT |
| itemType | ENUM | ✅ | — | values: vehicle, asset |
| itemId | INTEGER | ✅ | — | polymorphic FK |
| assignedBy | INTEGER | ✅ | — | FK → users.id, ON DELETE RESTRICT |
| assignedAt | DATE | ❌ | NOW | createdAt mapped, updatedAt: false |
| returnedAt | DATE | ❌ | — | |
| handoverOdometer | DECIMAL(12,2) | ❌ | — | |
| handoverFuelLevel | DECIMAL(5,2) | ❌ | — | |
| receiverNotes | TEXT | ❌ | — | |
| hasReceiverIssue | BOOLEAN | ❌ | false | |
| conditionOnAssign | TEXT | ❌ | — | |
| conditionOnReturn | TEXT | ❌ | — | |
| notes | TEXT | ❌ | — | |

**العلاقات (Associations):**
- `belongsTo` User → FK: custodianId, as: "custodian"
- `belongsTo` User → FK: assignedBy, as: "assigner"
- `hasMany` VehicleHandover → FK: custodyId, as: "vehicleHandovers"

**Hooks:** لا يوجد

---

### 21. Asset (الجدول في قاعدة البيانات: `assets`)

**الملف:** `database/models/Asset.js`

**الغرض:** يمثل الأصول/العهد (أجهزة، معدات، إلخ).

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| name | STRING | ✅ | — | |
| type | STRING | ✅ | 'other' | |
| serialNumber | STRING | ❌ | — | unique |
| branchId | INTEGER | ❌ | — | FK → branches.id, ON DELETE SET NULL |
| value | DECIMAL(12,2) | ❌ | — | |
| status | ENUM | ❌ | 'available' | values: available, assigned, in_use, returned, maintenance, lost, damaged |
| notes | TEXT | ❌ | — | |

**العلاقات (Associations):**
- `belongsTo` Branch → FK: branchId, as: "branch"
- `hasMany` AssetAssignment → FK: assetId, as: "assignments"

**Hooks:** لا يوجد

---

### 22. AssetAssignment (الجدول في قاعدة البيانات: `asset_assignments`)

**الملف:** `database/models/AssetAssignment.js`

**الغرض:** يسجل تعيين أصل لمستخدم (تسليم واستلام وإرجاع).

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| assetId | INTEGER | ✅ | — | FK → assets.id, ON DELETE CASCADE |
| userId | INTEGER | ✅ | — | FK → users.id, ON DELETE CASCADE |
| assignedById | INTEGER | ❌ | — | FK → users.id, ON DELETE SET NULL |
| assignedAt | DATE | ❌ | NOW | |
| receivedAt | DATE | ❌ | — | |
| returnedAt | DATE | ❌ | — | |
| handoverNotes | TEXT | ❌ | — | |
| returnNotes | TEXT | ❌ | — | |

**العلاقات (Associations):**
- `belongsTo` Asset → FK: assetId, as: "asset"
- `belongsTo` User → FK: userId, as: "user"
- `belongsTo` User → FK: assignedById, as: "assignedBy"

**Hooks:** لا يوجد

---

### 23. DelegateLocation (الجدول في قاعدة البيانات: `delegate_locations`)

**الملف:** `database/models/DelegateLocation.js`

**الغرض:** يسجل مواقع GPS للمندوبين (location pings) لأغراض التتبع.

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| delegateId | INTEGER | ✅ | — | FK → users.id, ON DELETE CASCADE |
| latitude | DECIMAL(10,8) | ✅ | — | |
| longitude | DECIMAL(11,8) | ✅ | — | |
| accuracy | DECIMAL(8,2) | ❌ | — | |
| speed | DECIMAL(8,2) | ❌ | — | |
| batteryLevel | INTEGER | ❌ | — | |
| recordedAt | DATE | ❌ | NOW | |

**العلاقات (Associations):**
- `belongsTo` User → FK: delegateId, as: "delegate"

**Hooks:** لا يوجد

---

### 24. RepLocation (الجدول في قاعدة البيانات: `rep_locations`)

**الملف:** `database/models/RepLocation.js`

**الغرض:** يسجل مواقع GPS للمندوبين/الممثلين (مشابه لـ DelegateLocation لكن بحقول مختلفة قليلاً).

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| userId | INTEGER | ✅ | — | FK → users.id, ON DELETE CASCADE |
| latitude | DECIMAL(10,7) | ✅ | — | |
| longitude | DECIMAL(10,7) | ✅ | — | |
| accuracy | DECIMAL(6,2) | ❌ | — | |
| speed | DECIMAL(6,2) | ❌ | — | |
| recordedAt | DATE | ❌ | NOW | createdAt mapped, updatedAt: false |

**العلاقات (Associations):**
- `belongsTo` User → FK: userId, as: "user"

**Hooks:** لا يوجد

---

### 25. Route (الجدول في قاعدة البيانات: `routes`)

**الملف:** `database/models/Route.js`

**الغرض:** يمثل مسارًا/رحلة لمندوب (بداية ونهاية ومسافة وحالة).

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| delegateId | INTEGER | ✅ | — | FK → users.id, ON DELETE CASCADE |
| userId | INTEGER | ❌ | — | FK → users.id, ON DELETE SET NULL |
| vehicleId | INTEGER | ❌ | — | FK → vehicles.id, ON DELETE SET NULL |
| taskId | INTEGER | ❌ | — | FK → tasks.id, ON DELETE SET NULL |
| startedAt | DATE | ✅ | NOW | |
| startTime | DATE | ❌ | — | field: start_time |
| endedAt | DATE | ❌ | — | |
| endTime | DATE | ❌ | — | field: end_time |
| startLat | DECIMAL(10,7) | ❌ | — | |
| startLng | DECIMAL(10,7) | ❌ | — | |
| endLat | DECIMAL(10,7) | ❌ | — | |
| endLng | DECIMAL(10,7) | ❌ | — | |
| distanceKm | DECIMAL(10,2) | ❌ | — | |
| totalDistanceKm | DECIMAL(8,2) | ❌ | — | |
| status | ENUM | ❌ | 'active' | values: active, in_progress, completed, cancelled |

**العلاقات (Associations):**
- `belongsTo` User → FK: delegateId, as: "delegate"
- `belongsTo` User → FK: userId, as: "user"
- `belongsTo` Vehicle → FK: vehicleId, as: "vehicle"
- `belongsTo` Task → FK: taskId, as: "task"
- `hasMany` RoutePoint → FK: routeId, as: "points"

**Hooks:** لا يوجد

---

### 26. RoutePoint (الجدول في قاعدة البيانات: `route_points`)

**الملف:** `database/models/RoutePoint.js`

**الغرض:** نقاط GPS على مسار Route (breadcrumb trail).

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| routeId | INTEGER | ✅ | — | FK → routes.id, ON DELETE CASCADE |
| latitude | DECIMAL(10,8) | ✅ | — | |
| longitude | DECIMAL(11,8) | ✅ | — | |
| accuracy | DECIMAL(8,2) | ❌ | — | |
| speed | DECIMAL(8,2) | ❌ | — | |
| batteryLevel | INTEGER | ❌ | — | |
| sequence | INTEGER | ✅ | 1 | |
| sequenceNo | INTEGER UNSIGNED | ❌ | — | field: sequence_no |
| recordedAt | DATE | ❌ | NOW | |

**العلاقات (Associations):**
- `belongsTo` Route → FK: routeId, as: "route"

**Hooks:** لا يوجد

---

### 27. FuelLog (الجدول في قاعدة البيانات: `fuel_logs`)

**الملف:** `database/models/FuelLog.js`

**الغرض:** يسجل عمليات التزود بالوقود للمركبات مع نظام موافقة.

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| vehicleId | INTEGER | ✅ | — | FK → vehicles.id, ON DELETE CASCADE |
| delegateId | INTEGER | ❌ | — | FK → users.id, ON DELETE SET NULL |
| userId | INTEGER | ❌ | — | FK → users.id, ON DELETE SET NULL (submitter) |
| liters | DECIMAL(10,2) | ✅ | — | |
| pricePerLiter | DECIMAL(10,2) | ✅ | — | |
| totalCost | DECIMAL(12,2) | ✅ | — | |
| stationName | STRING | ❌ | — | |
| receiptImageUrl | STRING | ❌ | — | |
| receiptImage | STRING | ❌ | — | |
| odometer | DECIMAL(12,2) | ❌ | — | |
| odometerReading | INTEGER UNSIGNED | ❌ | — | |
| approvedBy | INTEGER | ❌ | — | FK → users.id, ON DELETE SET NULL |
| approvalStatus | ENUM | ✅ | 'pending' | values: pending, approved, rejected |
| approvedAt | DATE | ❌ | — | |
| rejectionReason | TEXT | ❌ | — | |
| fueledAt | DATE | ❌ | NOW | |
| recordedAt | DATE | ❌ | — | |

**العلاقات (Associations):**
- `belongsTo` Vehicle → FK: vehicleId, as: "vehicle"
- `belongsTo` User → FK: delegateId, as: "delegate"
- `belongsTo` User → FK: userId, as: "user"
- `belongsTo` User → FK: approvedBy, as: "approver"

**Hooks:** لا يوجد

---

### 28. Notification (الجدول في قاعدة البيانات: `notifications`)

**الملف:** `database/models/Notification.js`

**الغرض:** إشعارات النظام للمستخدمين.

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| userId | INTEGER | ✅ | — | FK → users.id, ON DELETE CASCADE |
| title | STRING | ✅ | — | |
| body | TEXT | ❌ | — | |
| type | STRING | ❌ | — | |
| data | JSON | ❌ | — | |
| isRead | BOOLEAN | ❌ | false | |
| readAt | DATE | ❌ | — | |

**العلاقات (Associations):**
- `belongsTo` User → FK: userId, as: "user"

**Hooks:** لا يوجد

---

### 29. AuditLog (الجدول في قاعدة البيانات: `audit_logs`)

**الملف:** `database/models/AuditLog.js`

**الغرض:** سجل تدقيق يسجل العمليات الحساسة (CRUD, login, logout) مع القيم القديمة والجديدة.

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| actorId | INTEGER | ❌ | — | FK → users.id, ON DELETE SET NULL |
| action | ENUM | ✅ | — | values: create, update, delete, assign, login, logout, other |
| entityType | STRING | ✅ | — | |
| entityId | INTEGER | ❌ | — | |
| oldValues | JSON | ❌ | — | |
| newValues | JSON | ❌ | — | |
| ipAddress | STRING | ❌ | — | |
| userAgent | STRING | ❌ | — | |
| metadata | JSON | ❌ | — | |

**العلاقات (Associations):**
- `belongsTo` User → FK: actorId, as: "actor"

**Hooks:** لا يوجد

---

### 30. ActivityLog (الجدول في قاعدة البيانات: `activity_logs`)

**الملف:** `database/models/ActivityLog.js`

**الغرض:** سجل نشاط خفيف (lightweight activity log) يسجل كل العمليات حسب الموديول.

**الحقول (Columns):**

| اسم الحقل | النوع (DataType) | إلزامي؟ | Default | ملاحظات |
|---|---|---|---|---|
| id | INTEGER | ✅ | autoIncrement | PK |
| userId | INTEGER | ❌ | — | FK → users.id, ON DELETE SET NULL |
| action | STRING | ✅ | — | |
| module | STRING | ✅ | — | |
| targetType | STRING | ❌ | — | |
| targetId | INTEGER | ❌ | — | |
| oldValue | JSON | ❌ | — | |
| newValue | JSON | ❌ | — | |
| ipAddress | STRING | ❌ | — | |

**ملاحظة:** `updatedAt: false`

**العلاقات (Associations):**
- `belongsTo` User → FK: userId, as: "user"

**Hooks:** لا يوجد

---

## جدول ملخص الـ Models

| # | Model | الجدول في DB | عدد الحقول | أهم علاقاته |
|---|---|---|---|---|
| 1 | User | users | 20 | belongsTo Role, Branch; hasMany Task, Chat, Message, Route, FuelLog, Notification, etc. |
| 2 | Role | roles | 7 | hasMany User; belongsToMany Permission |
| 3 | Permission | permissions | 6 | belongsToMany Role |
| 4 | RolePermission | role_permissions | 3 | belongsTo Role, Permission |
| 5 | Organization | organizations | 6 | hasMany Branch |
| 6 | Branch | branches | 14 | belongsTo Organization; hasMany User, Task, Vehicle, Asset, Message |
| 7 | BranchUser | branch_users | 4 | belongsTo Branch, User |
| 8 | SupervisorDelegate | supervisor_delegates | 4 | belongsTo User (×2) |
| 9 | Task | tasks | 14 | belongsTo User(×2), Branch; hasMany TaskUpdate, TaskComment, Route |
| 10 | TaskUpdate | task_updates | 6 | belongsTo Task, User |
| 11 | TaskComment | task_comments | 5 | belongsTo Task, User |
| 12 | Chat | chats | 5 | belongsTo User(×2); hasMany ChatMessage |
| 13 | ChatMessage | chat_messages | 6 | belongsTo Chat, User |
| 14 | Message | messages | 8 | belongsTo Branch, User(×2) |
| 15 | Vehicle | vehicles | 10 | belongsTo Branch; hasMany VehicleAssignment, Route, FuelLog, VehicleCheck, VehicleStatusLog, VehicleHandover |
| 16 | VehicleAssignment | vehicle_assignments | 10 | ⚠️ Deprecated; belongsTo Vehicle, User(×2) |
| 17 | VehicleCheck | vehicle_checks | 8 | belongsTo Vehicle, User |
| 18 | VehicleStatusLog | vehicle_status_logs | 7 | belongsTo Vehicle, User |
| 19 | VehicleHandover | vehicle_handovers | 10 | belongsTo Vehicle, Custody, User(×2) |
| 20 | Custody | custodies | 14 | belongsTo User(×2); hasMany VehicleHandover |
| 21 | Asset | assets | 8 | belongsTo Branch; hasMany AssetAssignment |
| 22 | AssetAssignment | asset_assignments | 9 | belongsTo Asset, User(×2) |
| 23 | DelegateLocation | delegate_locations | 8 | belongsTo User |
| 24 | RepLocation | rep_locations | 7 | belongsTo User |
| 25 | Route | routes | 17 | belongsTo User(×2), Vehicle, Task; hasMany RoutePoint |
| 26 | RoutePoint | route_points | 10 | belongsTo Route |
| 27 | FuelLog | fuel_logs | 18 | belongsTo Vehicle, User(×3) |
| 28 | Notification | notifications | 8 | belongsTo User |
| 29 | AuditLog | audit_logs | 10 | belongsTo User |
| 30 | ActivityLog | activity_logs | 9 | belongsTo User |

---

# القسم الثاني: كل الـ Controllers

مجلد الـ Controllers: `src/module/*/` (كل module فيه controller خاص)
عدد الـ Controllers: **15 controller**

---

### 1. auth.controller.js

**الملف:** `src/module/auth/auth.controller.js`

**المسؤولية العامة:** المصادقة — تسجيل، دخول، خروج، إعادة تعيين كلمة المرور.

**كل function موجودة فعليًا:**

| اسم الـ Function | الـ Route | إيه اللي بتعمله |
|---|---|---|
| register | POST /api/v1/auth/register | ينشئ مستخدم جديد ويرجع بياناته بدون password |
| login | POST /api/v1/auth/login | يتحقق من credentials (email/phone + password)، يمنع المحظورين والمحذوفين، يحدث lastLoginAt، يرجع JWT token |
| me | GET /api/v1/auth/me | يرجع بيانات المستخدم الحالي (authenticated) |
| logout | POST /api/v1/auth/logout | يزيد tokenVersion لإبطال كل JWT tokens الفعالة |
| changePassword | PATCH /api/v1/auth/change-password | يغير كلمة المرور بعد التحقق من القديمة، يبطل tokens |
| forgotPassword | POST /api/v1/auth/forgot-password | يولد resetCode ويرسله بالإيميل |
| verifyResetCode | POST /api/v1/auth/verify-reset-code | يتحقق من صلاحية resetCode |
| resetPassword | POST /api/v1/auth/reset-password | يعيد تعيين كلمة المرور باستخدام resetCode |

---

### 2. user.controller.js

**الملف:** `src/module/user/user.controller.js`

**المسؤولية العامة:** إدارة المستخدمين (CRUD + رفع صور + فروع).

**كل function موجودة فعليًا:**

| اسم الـ Function | الـ Route | إيه اللي بتعمله |
|---|---|---|
| addUser | POST /api/v1/users/ | ينشئ مستخدم جديد مع resetCode ويرسل إيميل ترحيب |
| allUsers | GET /api/v1/users/ | يجيب كل المستخدمين مع pagination, search, filter, sort |
| oneUser | GET /api/v1/users/:id | يجيب بيانات مستخدم واحد |
| updateUser | PATCH/PUT /api/v1/users/:id | يحدث بيانات مستخدم |
| softDeleteUser | DELETE /api/v1/users/:id | يعمل soft delete (isDeleted=true, isActive=false, status=inactive) |
| hardDeleteUser | DELETE /api/v1/users/:id/hard | يحذف المستخدم نهائيًا من قاعدة البيانات |
| uploadUserImage | PATCH /api/v1/users/:id/image | يرفع صورة البروفايل |
| supervisedBranches | GET /api/v1/users/:id/supervised-branches | يجيب الفروع اللي المستخدم مشرف عليها |
| userBranches | GET /api/v1/users/:id/branches | يجيب الفرع المباشر للمستخدم |
| deleteUser | — | alias لـ softDeleteUser (مش مربوطة بـ route مباشر) |

---

### 3. branches.controller.js

**الملف:** `src/module/branches/branches.controller.js`

**المسؤولية العامة:** إدارة الفروع وأعضائها ومشرفيها.

**كل function موجودة فعليًا:**

| اسم الـ Function | الـ Route | إيه اللي بتعمله |
|---|---|---|
| allBranches | GET /api/v1/branches/ | يجيب كل الفروع مع pagination, search, filter |
| createBranch | POST /api/v1/branches/ | ينشئ فرع جديد |
| oneBranch | GET /api/v1/branches/:id | يجيب بيانات فرع واحد |
| updateBranch | PATCH /api/v1/branches/:id | يحدث بيانات فرع |
| assignBranchSupervisor | POST /api/v1/branches/:id/supervisors | يعين مشرف لفرع (يتحقق إنه supervisor role) |
| removeBranchSupervisor | DELETE /api/v1/branches/:id/supervisors/:userId | يزيل مشرف من فرع مع تعيين بديل لو كان primary |
| addBranchMember | POST /api/v1/branches/:id/members | يضيف عضو لفرع (يحدث users.branchId) |
| removeBranchMember | DELETE /api/v1/branches/:id/members/:userId | يزيل عضو من فرع (يصفر users.branchId) |
| branchMembers | GET /api/v1/branches/:id/members | يجيب أعضاء فرع (من users.branchId) |
| branchSupervisors | GET /api/v1/branches/:id/supervisors | يجيب مشرفي فرع |

---

### 4. tasks.controller.js

**الملف:** `src/module/tasks/tasks.controller.js`

**المسؤولية العامة:** إدارة المهام (CRUD + تحديث حالة + إعادة تعيين + تعليقات).

**كل function موجودة فعليًا:**

| اسم الـ Function | الـ Route | إيه اللي بتعمله |
|---|---|---|
| createTask | POST /api/v1/tasks/ | ينشئ مهمة جديدة مع TaskUpdate وإشعار للمُعيَّن إليه |
| allTasks | GET /api/v1/tasks/ | يجيب كل المهام مع pagination, search, filter |
| oneTask | GET /api/v1/tasks/:id | يجيب تفاصيل مهمة واحدة مع updates وcomments |
| updateTaskStatus | PATCH /api/v1/tasks/:id/status | يحدث حالة المهمة مع TaskUpdate وإشعار |
| reassignTask | PATCH /api/v1/tasks/:id/reassign | يعيد تعيين المهمة لمستخدم آخر مع إشعار |
| updateTask | PATCH /api/v1/tasks/:id | يحدث تفاصيل المهمة (title, description, etc.) |
| addTaskComment | POST /api/v1/tasks/:id/comments | يضيف تعليق على المهمة |
| updateTaskComment | PATCH /api/v1/tasks/:taskId/comments/:commentId | يحدث تعليق (مع فحص canAccessSelfOrPermission) |
| deleteTaskComment | DELETE /api/v1/tasks/:taskId/comments/:commentId | يحذف تعليق |
| cancelTask | PATCH /api/v1/tasks/:id/cancel أو DELETE /api/v1/tasks/:id | يلغي المهمة (status=cancelled) مع إشعار |
| deleteTask | — | alias لـ cancelTask |

---

### 5. vehicles.controller.js

**الملف:** `src/module/vehicles/vehicles.controller.js`

**المسؤولية العامة:** إدارة المركبات (CRUD + فحوصات + حالة + تسليم + عهدة).

**كل function موجودة فعليًا:**

| اسم الـ Function | الـ Route | إيه اللي بتعمله |
|---|---|---|
| createVehicle | POST /api/v1/vehicles/ | ينشئ مركبة جديدة |
| allVehicles | GET /api/v1/vehicles/ | يجيب كل المركبات مع pagination |
| oneVehicle | GET /api/v1/vehicles/:id | يجيب تفاصيل مركبة مع assignments, checks, statusLogs |
| updateVehicle | PATCH/PUT /api/v1/vehicles/:id | يحدث بيانات مركبة |
| deleteVehicle | DELETE /api/v1/vehicles/:id | يحذف مركبة نهائيًا |
| currentVehicleHolder | GET /api/v1/vehicles/:id/current-holder | يجيب الحامل الحالي للمركبة (من Custody) |
| createVehicleCheck | POST /api/v1/vehicles/:id/checks | يسجل فحص مركبة |
| createVehicleStatusLog | POST /api/v1/vehicles/:id/status-logs | يسجل تغيير حالة مركبة ويحدث Vehicle.status |
| handoverVehicle | POST /api/v1/vehicles/:id/handover | يعمل تسليم مركبة: يقفل custody قديم، ينشئ custody جديد + VehicleHandover، يُشعر المشرفين لو فيه issue |
| vehicleHandoverHistory | GET /api/v1/vehicles/:id/handovers | يجيب تاريخ تسليمات المركبة |
| listVehicleAssignments | GET /api/v1/vehicles/:id/assignments | ⚠️ Deprecated — يجيب تعيينات المركبة القديمة (read-only) |
| listVehicleChecks | GET /api/v1/vehicles/:id/checks | يجيب فحوصات المركبة |
| listVehicleStatusLogs | GET /api/v1/vehicles/:id/status-logs | يجيب سجل حالات المركبة |

---

### 6. chat.controller.js

**الملف:** `src/module/chat/chat.controller.js`

**المسؤولية العامة:** المحادثات والرسائل المباشرة (Chat + Direct Messages).

**كل function موجودة فعليًا:**

| اسم الـ Function | الـ Route | إيه اللي بتعمله |
|---|---|---|
| getOrCreateChat | POST /api/v1/chat/ | ينشئ أو يجيب محادثة بين مشرف ومندوب |
| conversations | GET /api/v1/chat/conversations | يجيب كل محادثات المستخدم الحالي مع آخر رسالة وعدد غير المقروء |
| chatMessages | GET /api/v1/chat/:id/messages | يجيب رسائل محادثة معينة |
| sendChatMessage | POST /api/v1/chat/:id/messages | يرسل رسالة في محادثة مع Socket.IO emit وإشعار |
| markChatMessagesRead | PATCH /api/v1/chat/:id/read | يعلم رسائل محادثة كمقروءة |
| directMessages | GET /api/v1/chat/direct/messages | يجيب الرسائل المباشرة بين مستخدمين |
| sendDirectMessage | POST /api/v1/chat/direct/messages | يرسل رسالة مباشرة |
| markDirectMessageRead | PATCH /api/v1/chat/direct/messages/:id/read | يعلم رسالة مباشرة كمقروءة |

---

### 7. assets.controller.js

**الملف:** `src/module/assets/assets.controller.js`

**المسؤولية العامة:** إدارة الأصول/العهد (CRUD + تعيين + إرجاع + سجل التعيينات).

**كل function موجودة فعليًا:**

| اسم الـ Function | الـ Route | إيه اللي بتعمله |
|---|---|---|
| createAsset | POST /api/v1/assets/ | ينشئ أصل جديد |
| allAssets | GET /api/v1/assets/ | يجيب كل الأصول مع pagination |
| oneAsset | GET /api/v1/assets/:id | يجيب تفاصيل أصل مع سجل التعيينات |
| updateAsset | PATCH/PUT /api/v1/assets/:id | يحدث بيانات أصل |
| deleteAsset | DELETE /api/v1/assets/:id | يحذف أصل نهائيًا |
| assignAsset | POST /api/v1/assets/:id/assign | يعين أصل لمستخدم (يقفل أي تعيين مفتوح أولاً) |
| returnAsset | PATCH /api/v1/assets/:id/return | يسجل إرجاع أصل ويُشعر المشرفين لو فيه ملاحظات |
| assetAssignments | GET /api/v1/assets/:id/assignments | يجيب سجل تعيينات أصل معين |

---

### 8. tracking.controller.js

**الملف:** `src/module/tracking/tracking.controller.js`

**المسؤولية العامة:** تتبع المواقع والمسارات (GPS pings, routes, delegate locations).

**كل function موجودة فعليًا:**

| اسم الـ Function | الـ Route | إيه اللي بتعمله |
|---|---|---|
| submitLocationPing | POST /api/v1/tracking/location | يسجل موقع GPS للمندوب ويبثه عبر Socket.IO |
| latestDelegateLocation | GET /api/v1/tracking/delegates/:delegateId/latest | يجيب آخر موقع لمندوب معين |
| delegateLocationHistory | GET /api/v1/tracking/delegates/:delegateId/history | يجيب تاريخ مواقع مندوب |
| latestVisibleDelegateLocations | GET /api/v1/tracking/delegates/latest | يجيب آخر مواقع كل المندوبين المرئيين للمستخدم الحالي |
| latestLocations | GET /api/v1/tracking/latest | يجيب آخر مواقع المستخدمين (من RepLocation) |
| startRoute | POST /api/v1/tracking/routes/start | يبدأ مسار جديد (يمنع لو فيه مسار مفتوح) |
| appendRoutePoints | POST /api/v1/tracking/routes/:id/points | يضيف نقاط GPS لمسار مفتوح |
| endRoute | PATCH /api/v1/tracking/routes/:id/end | ينهي مسار ويحسب المسافة الإجمالية (Haversine) |
| routeHistory | GET /api/v1/tracking/routes/history | يجيب تاريخ المسارات لمستخدم |

---

### 9. fuel-logs.controller.js

**الملف:** `src/module/fuel-logs/fuel-logs.controller.js`

**المسؤولية العامة:** إدارة سجلات الوقود (CRUD + موافقة/رفض + رفع صورة إيصال).

**كل function موجودة فعليًا:**

| اسم الـ Function | الـ Route | إيه اللي بتعمله |
|---|---|---|
| createFuelLog | POST /api/v1/fuel-logs/ | ينشئ سجل وقود مع صورة إيصال ويُشعر المشرفين |
| allFuelLogs | GET /api/v1/fuel-logs/ | يجيب كل سجلات الوقود مع pagination وفلاتر (vehicleId, userId, approvalStatus, dateRange) |
| oneFuelLog | GET /api/v1/fuel-logs/:id | يجيب تفاصيل سجل وقود |
| updateFuelLog | PATCH /api/v1/fuel-logs/:id | يحدث سجل وقود |
| deleteFuelLog | DELETE /api/v1/fuel-logs/:id | يحذف سجل وقود |
| approveFuelLog | PATCH /api/v1/fuel-logs/:id/approve | يوافق على سجل وقود ويُشعر المقدم |
| rejectFuelLog | PATCH /api/v1/fuel-logs/:id/reject | يرفض سجل وقود مع سبب ويُشعر المقدم |

---

### 10. roles-permissions.controller.js

**الملف:** `src/module/roles-permissions/roles-permissions.controller.js`

**المسؤولية العامة:** إدارة الأدوار والصلاحيات (RBAC).

**كل function موجودة فعليًا:**

| اسم الـ Function | الـ Route | إيه اللي بتعمله |
|---|---|---|
| allRoles | GET /api/v1/roles-permissions/roles | يجيب كل الأدوار مع pagination |
| allPermissions | GET /api/v1/roles-permissions/permissions | يجيب كل الصلاحيات مع pagination |
| oneRole | GET /api/v1/roles-permissions/roles/:id | يجيب تفاصيل دور مع صلاحياته |
| createRole | POST /api/v1/roles-permissions/roles | ينشئ دور جديد (يمنع slug مكرر) |
| updateRole | PATCH /api/v1/roles-permissions/roles/:id | يحدث دور |
| deleteRole | DELETE /api/v1/roles-permissions/roles/:id | يحذف دور (يمنع system roles وأدوار مربوطة بمستخدمين) |
| rolePermissions | GET /api/v1/roles-permissions/roles/:id/permissions | يجيب صلاحيات دور معين |
| replaceRolePermissions | PUT /api/v1/roles-permissions/roles/:id/permissions | يستبدل كل صلاحيات دور بقائمة جديدة |

---

### 11. supervisor-delegates.controller.js

**الملف:** `src/module/supervisor-delegates/supervisor-delegates.controller.js`

**المسؤولية العامة:** إدارة ربط المشرفين بالمندوبين.

**كل function موجودة فعليًا:**

| اسم الـ Function | الـ Route | إيه اللي بتعمله |
|---|---|---|
| allSupervisorDelegates | GET /api/v1/supervisor-delegates/ | يجيب كل الربط بين المشرفين والمندوبين |
| createSupervisorDelegate | POST /api/v1/supervisor-delegates/ | ينشئ ربط (يتحقق إن المشرف مربوط بفرع المندوب) |
| oneSupervisorDelegate | GET /api/v1/supervisor-delegates/:id | يجيب تفاصيل ربط واحد |
| updateSupervisorDelegate | PATCH /api/v1/supervisor-delegates/:id | يحدث حالة الربط (isActive) |
| deleteSupervisorDelegate | DELETE /api/v1/supervisor-delegates/:id | يحذف ربط |
| delegatesForSupervisor | GET /api/v1/supervisor-delegates/supervisors/:id/delegates | يجيب مندوبي مشرف معين |
| supervisorsForDelegate | GET /api/v1/supervisor-delegates/delegates/:id/supervisors | يجيب مشرفي مندوب معين |

---

### 12. notifications.controller.js

**الملف:** `src/module/notifications/notifications.controller.js`

**المسؤولية العامة:** إدارة إشعارات المستخدم (عرض + علامة مقروء).

**كل function موجودة فعليًا:**

| اسم الـ Function | الـ Route | إيه اللي بتعمله |
|---|---|---|
| allNotifications | GET /api/v1/notifications/ | يجيب إشعارات المستخدم الحالي مع pagination وفلتر isRead |
| markNotificationRead | PATCH /api/v1/notifications/:id/read | يعلم إشعار واحد كمقروء |
| markAllNotificationsRead | PATCH /api/v1/notifications/read-all | يعلم كل الإشعارات غير المقروءة كمقروءة |

---

### 13. dashboard.controller.js

**الملف:** `src/module/dashboard/dashboard.controller.js`

**المسؤولية العامة:** لوحة التحكم — ملخص إحصائي شامل.

**كل function موجودة فعليًا:**

| اسم الـ Function | الـ Route | إيه اللي بتعمله |
|---|---|---|
| dashboardSummary | GET /api/v1/dashboard/summary | يجيب ملخص شامل: إجمالي المستخدمين/الفروع/المهام/المركبات/الأصول، تفصيل بالحالة والأولوية والدور، وآخر 5 مهام و5 سجلات وقود |

---

### 14. audit.controller.js

**الملف:** `src/module/audit/audit.controller.js`

**المسؤولية العامة:** عرض سجلات التدقيق والنشاط.

**كل function موجودة فعليًا:**

| اسم الـ Function | الـ Route | إيه اللي بتعمله |
|---|---|---|
| allAuditLogs | GET /api/v1/audit/logs | يجيب سجلات التدقيق/النشاط. يدعم 3 أوضاع: logType=audit (AuditLog فقط)، logType=activity (ActivityLog فقط)، أو all (يدمج الاثنين ويرتبهم بالتاريخ) |

---

### 15. organization.controller.js

**الملف:** `src/module/organization/organization.controller.js`

**المسؤولية العامة:** إدارة بيانات المؤسسة (singleton).

**كل function موجودة فعليًا:**

| اسم الـ Function | الـ Route | إيه اللي بتعمله |
|---|---|---|
| getOrganization | GET /api/v1/organization/ | يجيب بيانات المؤسسة مع فروعها |
| saveOrganization | POST/PUT/PATCH /api/v1/organization/ | ينشئ أو يحدث بيانات المؤسسة (upsert) ويربط الفروع اليتيمة بيها |

---

## جدول ملخص الـ Controllers

| # | Controller | عدد الـ Functions | الـ Models اللي بيستخدمها |
|---|---|---|---|
| 1 | auth.controller.js | 8 | User, Role, Branch |
| 2 | user.controller.js | 10 | User, Role, Branch, Organization |
| 3 | branches.controller.js | 10 | Branch, BranchUser, Organization, User, Role |
| 4 | tasks.controller.js | 11 | Task, TaskUpdate, TaskComment, User, Branch |
| 5 | vehicles.controller.js | 13 | Vehicle, VehicleAssignment, VehicleCheck, VehicleStatusLog, VehicleHandover, Custody, Branch, User |
| 6 | chat.controller.js | 8 | Chat, ChatMessage, Message, User |
| 7 | assets.controller.js | 8 | Asset, AssetAssignment, Branch, User |
| 8 | tracking.controller.js | 9 | Route, RoutePoint, RepLocation, DelegateLocation (via service), User, Branch, Role, Vehicle, Task |
| 9 | fuel-logs.controller.js | 7 | FuelLog, Vehicle, Branch, User |
| 10 | roles-permissions.controller.js | 8 | Role, Permission, RolePermission, User |
| 11 | supervisor-delegates.controller.js | 7 | SupervisorDelegate, User, Branch |
| 12 | notifications.controller.js | 3 | Notification |
| 13 | dashboard.controller.js | 1 | User, Role, Branch, Task, Vehicle, Asset, FuelLog |
| 14 | audit.controller.js | 1 | AuditLog, ActivityLog, User |
| 15 | organization.controller.js | 2 | Organization, Branch |

---

# القسم الثالث: خريطة الربط (Controllers ↔ Models ↔ Routes)

## Route Prefixes (من bootstrap.js)

| Prefix | Module |
|---|---|
| /api/v1/assets | assets |
| /api/v1/audit | audit |
| /api/v1/auth | auth |
| /api/v1/branches | branches |
| /api/v1/chat | chat |
| /api/v1/dashboard | dashboard |
| /api/v1/fuel-logs | fuel-logs |
| /api/v1/notifications | notifications |
| /api/v1/organization | organization |
| /api/v1/roles-permissions | roles-permissions |
| /api/v1/supervisor-delegates | supervisor-delegates |
| /api/v1/tracking | tracking |
| /api/v1/tasks | tasks |
| /api/v1/users | users |
| /api/v1/vehicles | vehicles |

## جدول الربط الكامل

| Route Path | HTTP Method | Controller.Function | الـ Models المستخدمة |
|---|---|---|---|
| /api/v1/auth/register | POST | auth.register | User |
| /api/v1/auth/login | POST | auth.login | User, Role, Branch |
| /api/v1/auth/me | GET | auth.me | User, Role, Branch |
| /api/v1/auth/logout | POST | auth.logout | User |
| /api/v1/auth/change-password | PATCH | auth.changePassword | User |
| /api/v1/auth/forgot-password | POST | auth.forgotPassword | User |
| /api/v1/auth/verify-reset-code | POST | auth.verifyResetCode | User |
| /api/v1/auth/reset-password | POST | auth.resetPassword | User |
| /api/v1/users/ | GET | user.allUsers | User, Role, Branch |
| /api/v1/users/ | POST | user.addUser | User, Role, Branch |
| /api/v1/users/:id | GET | user.oneUser | User, Role, Branch |
| /api/v1/users/:id | PATCH/PUT | user.updateUser | User, Role, Branch |
| /api/v1/users/:id | DELETE | user.softDeleteUser | User |
| /api/v1/users/:id/hard | DELETE | user.hardDeleteUser | User |
| /api/v1/users/:id/soft | DELETE | user.softDeleteUser | User |
| /api/v1/users/:id/image | PATCH | user.uploadUserImage | User, Role, Branch |
| /api/v1/users/:id/profile-image | PATCH | user.uploadUserImage | User, Role, Branch |
| /api/v1/users/:id/supervised-branches | GET | user.supervisedBranches | User, Branch, Organization |
| /api/v1/users/:id/branches | GET | user.userBranches | User, Branch, Organization |
| /api/v1/branches/ | GET | branches.allBranches | Branch, Organization, User, Role |
| /api/v1/branches/ | POST | branches.createBranch | Branch |
| /api/v1/branches/:id | GET | branches.oneBranch | Branch, Organization, User, Role |
| /api/v1/branches/:id | PATCH | branches.updateBranch | Branch |
| /api/v1/branches/:id/supervisors | GET | branches.branchSupervisors | Branch, Organization, User, Role |
| /api/v1/branches/:id/supervisors | POST | branches.assignBranchSupervisor | Branch, BranchUser, User, Role |
| /api/v1/branches/:id/supervisors/:userId | DELETE | branches.removeBranchSupervisor | Branch, BranchUser |
| /api/v1/branches/:id/members | GET | branches.branchMembers | Branch, User, Role |
| /api/v1/branches/:id/members | POST | branches.addBranchMember | Branch, BranchUser, User |
| /api/v1/branches/:id/members/:userId | DELETE | branches.removeBranchMember | Branch, BranchUser, User |
| /api/v1/tasks/ | GET | tasks.allTasks | Task, User, Branch |
| /api/v1/tasks/ | POST | tasks.createTask | Task, TaskUpdate, User, Branch |
| /api/v1/tasks/:id | GET | tasks.oneTask | Task, TaskUpdate, TaskComment, User, Branch |
| /api/v1/tasks/:id | PATCH | tasks.updateTask | Task, TaskUpdate |
| /api/v1/tasks/:id | DELETE | tasks.cancelTask | Task, TaskUpdate |
| /api/v1/tasks/:id/status | PATCH | tasks.updateTaskStatus | Task, TaskUpdate |
| /api/v1/tasks/:id/reassign | PATCH | tasks.reassignTask | Task, TaskUpdate, User |
| /api/v1/tasks/:id/cancel | PATCH | tasks.cancelTask | Task, TaskUpdate |
| /api/v1/tasks/:id/comments | POST | tasks.addTaskComment | Task, TaskComment, User |
| /api/v1/tasks/:taskId/comments/:commentId | PATCH | tasks.updateTaskComment | TaskComment |
| /api/v1/tasks/:taskId/comments/:commentId | DELETE | tasks.deleteTaskComment | TaskComment |
| /api/v1/vehicles/ | GET | vehicles.allVehicles | Vehicle, Branch |
| /api/v1/vehicles/ | POST | vehicles.createVehicle | Vehicle |
| /api/v1/vehicles/:id | GET | vehicles.oneVehicle | Vehicle, Branch, VehicleAssignment, VehicleCheck, VehicleStatusLog, User |
| /api/v1/vehicles/:id | PATCH/PUT | vehicles.updateVehicle | Vehicle |
| /api/v1/vehicles/:id | DELETE | vehicles.deleteVehicle | Vehicle |
| /api/v1/vehicles/:id/current-holder | GET | vehicles.currentVehicleHolder | Vehicle, Custody, User |
| /api/v1/vehicles/:id/handovers | GET | vehicles.vehicleHandoverHistory | Vehicle, VehicleHandover, User, Custody |
| /api/v1/vehicles/:id/handover | POST | vehicles.handoverVehicle | Vehicle, Custody, VehicleHandover, User, Branch |
| /api/v1/vehicles/:id/assignments | GET | vehicles.listVehicleAssignments | Vehicle, VehicleAssignment, User |
| /api/v1/vehicles/:id/checks | GET | vehicles.listVehicleChecks | Vehicle, VehicleCheck, User |
| /api/v1/vehicles/:id/checks | POST | vehicles.createVehicleCheck | Vehicle, VehicleCheck, User |
| /api/v1/vehicles/:id/status-logs | GET | vehicles.listVehicleStatusLogs | Vehicle, VehicleStatusLog, User |
| /api/v1/vehicles/:id/status-logs | POST | vehicles.createVehicleStatusLog | Vehicle, VehicleStatusLog |
| /api/v1/chat/ | POST | chat.getOrCreateChat | Chat, User |
| /api/v1/chat/conversations | GET | chat.conversations | Chat, ChatMessage, User |
| /api/v1/chat/:id/messages | GET | chat.chatMessages | Chat, ChatMessage, User |
| /api/v1/chat/:id/messages | POST | chat.sendChatMessage | Chat, ChatMessage, User |
| /api/v1/chat/:id/read | PATCH | chat.markChatMessagesRead | Chat, ChatMessage |
| /api/v1/chat/direct/messages | GET | chat.directMessages | Message, User |
| /api/v1/chat/direct/messages | POST | chat.sendDirectMessage | Message, User |
| /api/v1/chat/direct/messages/:id/read | PATCH | chat.markDirectMessageRead | Message |
| /api/v1/assets/ | GET | assets.allAssets | Asset, Branch |
| /api/v1/assets/ | POST | assets.createAsset | Asset |
| /api/v1/assets/:id | GET | assets.oneAsset | Asset, AssetAssignment, Branch, User |
| /api/v1/assets/:id | PATCH/PUT | assets.updateAsset | Asset |
| /api/v1/assets/:id | DELETE | assets.deleteAsset | Asset |
| /api/v1/assets/:id/assign | POST | assets.assignAsset | Asset, AssetAssignment, User |
| /api/v1/assets/:id/return | PATCH | assets.returnAsset | Asset, AssetAssignment, User, Branch |
| /api/v1/assets/:id/assignments | GET | assets.assetAssignments | Asset, AssetAssignment, User |
| /api/v1/tracking/location | POST | tracking.submitLocationPing | DelegateLocation, User |
| /api/v1/tracking/latest | GET | tracking.latestLocations | RepLocation, User, Branch |
| /api/v1/tracking/delegates/latest | GET | tracking.latestVisibleDelegateLocations | DelegateLocation, User, Role, Branch |
| /api/v1/tracking/delegates/:delegateId/latest | GET | tracking.latestDelegateLocation | DelegateLocation, User |
| /api/v1/tracking/delegates/:delegateId/history | GET | tracking.delegateLocationHistory | DelegateLocation, User |
| /api/v1/tracking/routes/start | POST | tracking.startRoute | Route |
| /api/v1/tracking/routes/:id/points | POST | tracking.appendRoutePoints | Route, RoutePoint |
| /api/v1/tracking/routes/:id/end | PATCH | tracking.endRoute | Route, RoutePoint |
| /api/v1/tracking/routes/history | GET | tracking.routeHistory | Route, RoutePoint, User, Vehicle, Task |
| /api/v1/fuel-logs/ | GET | fuel-logs.allFuelLogs | FuelLog, Vehicle, User |
| /api/v1/fuel-logs/ | POST | fuel-logs.createFuelLog | FuelLog, Vehicle, User, Branch |
| /api/v1/fuel-logs/:id | GET | fuel-logs.oneFuelLog | FuelLog, Vehicle, User |
| /api/v1/fuel-logs/:id | PATCH | fuel-logs.updateFuelLog | FuelLog |
| /api/v1/fuel-logs/:id | DELETE | fuel-logs.deleteFuelLog | FuelLog |
| /api/v1/fuel-logs/:id/approve | PATCH | fuel-logs.approveFuelLog | FuelLog, Vehicle, User |
| /api/v1/fuel-logs/:id/reject | PATCH | fuel-logs.rejectFuelLog | FuelLog, Vehicle, User |
| /api/v1/roles-permissions/roles | GET | roles-permissions.allRoles | Role |
| /api/v1/roles-permissions/roles | POST | roles-permissions.createRole | Role |
| /api/v1/roles-permissions/roles/:id | GET | roles-permissions.oneRole | Role, Permission |
| /api/v1/roles-permissions/roles/:id | PATCH | roles-permissions.updateRole | Role |
| /api/v1/roles-permissions/roles/:id | DELETE | roles-permissions.deleteRole | Role, User |
| /api/v1/roles-permissions/permissions | GET | roles-permissions.allPermissions | Permission |
| /api/v1/roles-permissions/roles/:id/permissions | GET | roles-permissions.rolePermissions | Role, Permission |
| /api/v1/roles-permissions/roles/:id/permissions | PUT | roles-permissions.replaceRolePermissions | Role, Permission, RolePermission |
| /api/v1/supervisor-delegates/ | GET | supervisor-delegates.allSupervisorDelegates | SupervisorDelegate, User, Branch |
| /api/v1/supervisor-delegates/ | POST | supervisor-delegates.createSupervisorDelegate | SupervisorDelegate, User, Branch |
| /api/v1/supervisor-delegates/:id | GET | supervisor-delegates.oneSupervisorDelegate | SupervisorDelegate, User, Branch |
| /api/v1/supervisor-delegates/:id | PATCH | supervisor-delegates.updateSupervisorDelegate | SupervisorDelegate, User, Branch |
| /api/v1/supervisor-delegates/:id | DELETE | supervisor-delegates.deleteSupervisorDelegate | SupervisorDelegate |
| /api/v1/supervisor-delegates/supervisors/:id/delegates | GET | supervisor-delegates.delegatesForSupervisor | User, Branch |
| /api/v1/supervisor-delegates/delegates/:id/supervisors | GET | supervisor-delegates.supervisorsForDelegate | User, Branch |
| /api/v1/notifications/ | GET | notifications.allNotifications | Notification |
| /api/v1/notifications/:id/read | PATCH | notifications.markNotificationRead | Notification |
| /api/v1/notifications/read-all | PATCH | notifications.markAllNotificationsRead | Notification |
| /api/v1/dashboard/summary | GET | dashboard.dashboardSummary | User, Role, Branch, Task, Vehicle, Asset, FuelLog |
| /api/v1/audit/logs | GET | audit.allAuditLogs | AuditLog, ActivityLog, User |
| /api/v1/organization/ | GET | organization.getOrganization | Organization, Branch |
| /api/v1/organization/ | POST/PUT/PATCH | organization.saveOrganization | Organization, Branch |

---

# ⚠️ ملاحظات وتكرار

## Models غير مستخدمة حاليًا (لا يوجد)
جميع الـ 30 model مستخدمة في controller واحد على الأقل.

## Models مُعلَّمة كـ Deprecated
- **VehicleAssignment** — ⚠️ Deprecated (2026-07-03). تم استبداله بـ Custody + VehicleHandover. الـ endpoint `GET /vehicles/:id/assignments` محفوظ للقراءة فقط (بيانات تاريخية).

## تكرار في المنطق
1. **`getBranchSupervisorIds()`** — نفس الـ helper function مكررة في 3 ملفات:
   - `vehicles.controller.js`
   - `assets.controller.js`
   - `fuel-logs.controller.js`
   
   كلهم يعملوا نفس الشيء: يجيبوا IDs المشرفين من BranchUser أو Branch.primarySupervisor. يُفضل نقلها لـ service مشترك.

2. **`normalizeNullableText()`** — مكررة في كل controller تقريبًا.

3. **`normalizeUploadPath()`** — مكررة في `user.controller.js` و `fuel-logs.controller.js`.

4. **حقول مكررة في بعض Models:**
   - `Route` فيه `startedAt` + `startTime` و `endedAt` + `endTime` — يبدو إن فيه migration حصلت ولسه الحقول القديمة موجودة.
   - `FuelLog` فيه `receiptImageUrl` + `receiptImage` و `odometer` + `odometerReading` — نفس السبب.
   - `Task` فيه `dueAt` + `dueDate`.

5. **`deleteUser` alias** في user.controller.js: `export const deleteUser = softDeleteUser;` — الـ alias معرّف لكنه مش مستخدم في أي route مباشرةً (الـ routes بتستخدم `softDeleteUser` مباشرة).

6. **`deleteTask` alias** في tasks.controller.js: `export const deleteTask = cancelTask;` — مش مستخدم مباشرة في routes.

## ملاحظات أخرى
- **DelegateLocation vs RepLocation**: نظامين مختلفين لتتبع المواقع بحقول متشابهة لكن بدقة مختلفة (DelegateLocation: DECIMAL(10,8) / RepLocation: DECIMAL(10,7)). يُحتمل إنهم لنوعين مختلفين من المستخدمين.
- الـ **Chat** module بيستخدم نموذجين مختلفين للرسائل: `ChatMessage` (داخل Chat room) و `Message` (direct messages). الاثنين بيستخدموا نفس الـ permission `chat.send`.

---

# ملخص نهائي

1. **عدد الـ Models الكلي:** 30 model
2. **عدد الـ Controllers الكلي:** 15 controller — **عدد الـ Functions الكلي:** 106 function
3. **ملاحظات:**
   - Model واحد deprecated: `VehicleAssignment`
   - 3 helper functions مكررة في أكتر من controller (`getBranchSupervisorIds`, `normalizeNullableText`, `normalizeUploadPath`)
   - حقول مكررة في بعض models (dueAt/dueDate, startedAt/startTime, receiptImage/receiptImageUrl)
   - 2 aliases غير مستخدمة مباشرة (`deleteUser`, `deleteTask`)
   - نظامين للرسائل (ChatMessage + Message) ونظامين لتتبع المواقع (DelegateLocation + RepLocation)