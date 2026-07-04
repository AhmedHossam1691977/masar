# Database Schema Documentation

هذا الملف يشرح الجداول الموجودة في نظام شركة المناديب، وظيفة كل جدول، وأهم العلاقات بين الجداول. التوثيق مبني على موديلات Sequelize الموجودة في `database/models`.

## نظرة عامة

النظام مقسم إلى أجزاء رئيسية:

- الصلاحيات والأدوار: `roles`, `permissions`, `role_permissions`.
- المستخدمون والفروع: `users`, `branches`, `branch_users`, `supervisor_delegates`.
- المهام: `tasks`, `task_updates`, `task_comments`.
- المحادثات: `chats`, `chat_messages`, `messages`.
- السيارات والعهد: `vehicles`, `vehicle_assignments`, `vehicle_handovers`, `assets`, `asset_assignments`, `custodies`.
- التتبع وخطوط السير: `delegate_locations`, `rep_locations`, `routes`, `route_points`.
- الوقود وفحص السيارات: `fuel_logs`, `vehicle_checks`, `vehicle_status_logs`.
- الإشعارات والسجلات: `notifications`, `audit_logs`, `activity_logs`.

## Tables

### `roles`

جدول الأدوار داخل النظام مثل `super_admin`, `admin`, `supervisor`, `rep`, `delegate`.

أهم الحقول:

- `id`: رقم الدور.
- `name`: اسم الدور المعروض.
- `slug`: كود الدور المستخدم برمجيًا.
- `description`: وصف الدور.
- `isActive`: هل الدور نشط.
- `is_system`: هل الدور أساسي ومحمي.

العلاقات:

- الدور له عدة مستخدمين: `Role hasMany User`.
- الدور له عدة صلاحيات من خلال `role_permissions`: `Role belongsToMany Permission`.

### `permissions`

جدول الصلاحيات الديناميكية، مثل `users.view`, `tasks.create`, `vehicles.track`.

أهم الحقول:

- `id`: رقم الصلاحية.
- `key`: كود الصلاحية.
- `name`: اسم الصلاحية.
- `module`: القسم التابع له الصلاحية مثل `users`, `tasks`, `fuel`.
- `description`: وصف الصلاحية.
- `is_active`: هل الصلاحية نشطة.

العلاقات:

- الصلاحية مرتبطة بعدة أدوار من خلال `role_permissions`: `Permission belongsToMany Role`.

### `role_permissions`

جدول وسيط يربط الأدوار بالصلاحيات.

أهم الحقول:

- `role_id`: الدور.
- `permission_id`: الصلاحية.

العلاقات:

- كل سجل ينتمي إلى دور واحد: `RolePermission belongsTo Role`.
- كل سجل ينتمي إلى صلاحية واحدة: `RolePermission belongsTo Permission`.

### `users`

جدول المستخدمين: Super Admin, Admin, Supervisor, Rep/Delegate.

أهم الحقول:

- `id`: رقم المستخدم.
- `name`: اسم المستخدم.
- `email`: البريد الإلكتروني.
- `password` / `password_hash`: كلمة المرور المشفرة.
- `role_id`: الدور الديناميكي.
- `branch_id`: الفرع المباشر للمستخدم.
- `phone`, `phoneNumber`: أرقام التواصل.
- `status`: حالة المستخدم `active`, `inactive`, `suspended`.
- `isActive`, `isBlock`: حالة التفعيل والحظر.
- `last_login_at`: آخر تسجيل دخول.

العلاقات:

- المستخدم ينتمي إلى دور: `User belongsTo Role`.
- المستخدم ينتمي إلى فرع مباشر: `User belongsTo Branch`.
- المستخدم يمكن ربطه بعدة فروع من خلال `branch_users`.
- المستخدم يمكن أن يكون مشرفًا على فروع.
- المستخدم يمكن أن يكون مشرفًا على مناديب من خلال `supervisor_delegates`.
- المستخدم يمكن أن ينشئ مهام أو تُسند إليه مهام.
- المستخدم يرسل ويستقبل رسائل.
- المستخدم يمكن أن يستلم سيارات أو عهد أو يسجل مواقع ووقود وسجلات.

### `branches`

جدول الفروع.

أهم الحقول:

- `id`: رقم الفرع.
- `name`: اسم الفرع.
- `address`: عنوان الفرع.
- `latitude`, `longitude`: إحداثيات الفرع.
- `supervisor_id`: المشرف المسؤول عن الفرع.
- `status`: حالة الفرع.
- `is_active`: هل الفرع نشط.

العلاقات:

- الفرع له عدة مستخدمين مباشرًا عن طريق `branch_id`.
- الفرع له عدة مستخدمين من خلال `branch_users`.
- الفرع ينتمي إلى مشرف.
- الفرع له مهام، رسائل، سيارات، وأصول.

### `branch_users`

جدول وسيط لربط المستخدمين بالفروع.

أهم الحقول:

- `branch_id`: الفرع.
- `user_id`: المستخدم.

العلاقات:

- ينتمي إلى فرع واحد.
- ينتمي إلى مستخدم واحد.

### `supervisor_delegates`

جدول يربط المشرفين بالمناديب.

أهم الحقول:

- `supervisor_id`: المشرف.
- `delegate_id`: المندوب.
- `is_active`: هل العلاقة نشطة.

العلاقات:

- كل سجل ينتمي إلى مشرف.
- كل سجل ينتمي إلى مندوب.
- يتيح علاقة many-to-many بين المستخدمين وبعضهم.

### `tasks`

جدول المهام المسندة للمناديب.

أهم الحقول:

- `id`: رقم المهمة.
- `title`: عنوان المهمة.
- `description`: وصف المهمة.
- `status`: حالة المهمة.
- `priority`: أولوية المهمة.
- `assigned_by_id`: المستخدم الذي أنشأ أو كلف بالمهمة.
- `assigned_to_id`: المستخدم المستلم للمهمة.
- `branch_id`: الفرع المرتبط بالمهمة.
- `due_at` / `due_date`: موعد التسليم.
- `completed_at`: وقت الإكمال.
- `latitude`, `longitude`: موقع المهمة عند الحاجة.

العلاقات:

- المهمة تنتمي إلى المستخدم المكلف: `assignedBy`.
- المهمة تنتمي إلى المستخدم المستلم: `assignedTo`.
- المهمة تنتمي إلى فرع.
- المهمة لها تحديثات في `task_updates`.
- المهمة لها تعليقات في `task_comments`.
- المهمة يمكن أن يكون لها خطوط سير في `routes`.

### `task_updates`

جدول تحديثات حالة المهمة.

أهم الحقول:

- `task_id`: المهمة.
- `user_id`: المستخدم الذي أضاف التحديث.
- `status`: الحالة الجديدة.
- `note`: ملاحظة.
- `attachment_url`: مرفق.

العلاقات:

- التحديث ينتمي إلى مهمة.
- التحديث ينتمي إلى مستخدم.

### `task_comments`

جدول تعليقات المهام.

أهم الحقول:

- `task_id`: المهمة.
- `user_id`: صاحب التعليق.
- `comment`: نص التعليق.
- `attachment`: مرفق اختياري.

العلاقات:

- التعليق ينتمي إلى مهمة.
- التعليق ينتمي إلى مستخدم.

### `chats`

جدول المحادثات الثنائية بين مشرف ومندوب.

أهم الحقول:

- `supervisor_id`: المشرف.
- `delegate_id`: المندوب.
- `last_message_at`: آخر وقت رسالة.
- `is_active`: هل المحادثة نشطة.

العلاقات:

- المحادثة تنتمي إلى مشرف.
- المحادثة تنتمي إلى مندوب.
- المحادثة لها رسائل في `chat_messages`.

### `chat_messages`

رسائل المحادثات داخل جدول `chats`.

أهم الحقول:

- `chat_id`: المحادثة.
- `sender_id`: مرسل الرسالة.
- `message`: نص الرسالة.
- `attachment_url`: مرفق.
- `read_at`: وقت القراءة.

العلاقات:

- الرسالة تنتمي إلى محادثة.
- الرسالة تنتمي إلى مرسل.

### `messages`

جدول رسائل مباشرة بين مستخدمين داخل فرع، مناسب لشات 1-to-1 بدون جدول conversation منفصل.

أهم الحقول:

- `branch_id`: الفرع.
- `sender_id`: المرسل.
- `receiver_id`: المستقبل.
- `body`: محتوى الرسالة.
- `attachment`: مرفق.
- `is_read`: هل تمت القراءة.
- `sent_at`: وقت الإرسال.

العلاقات:

- الرسالة تنتمي إلى فرع.
- الرسالة تنتمي إلى مرسل.
- الرسالة تنتمي إلى مستقبل.

### `vehicles`

جدول السيارات.

أهم الحقول:

- `plate_number`: رقم اللوحة.
- `brand`, `model`, `year`, `color`: بيانات السيارة.
- `branch_id`: الفرع التابعة له السيارة.
- `status`: حالة السيارة.
- `current_odometer`: عداد الكيلومترات الحالي.
- `notes`: ملاحظات.

العلاقات:

- السيارة تنتمي إلى فرع.
- السيارة لها تعيينات في `vehicle_assignments`.
- السيارة لها خطوط سير في `routes`.
- السيارة لها سجلات وقود في `fuel_logs`.
- السيارة لها فحوصات في `vehicle_checks`.
- السيارة لها سجلات حالة في `vehicle_status_logs`.

### `vehicle_assignments`

جدول تسليم السيارات للمناديب.

أهم الحقول:

- `vehicle_id`: السيارة.
- `delegate_id`: المندوب المستلم.
- `assigned_by_id`: المستخدم الذي سلم السيارة.
- `assigned_at`: وقت التسليم.
- `returned_at`: وقت الإرجاع.
- `start_odometer`, `end_odometer`: العداد وقت التسليم والإرجاع.
- `handover_notes`, `return_notes`: ملاحظات التسليم والإرجاع.

العلاقات:

- التعيين ينتمي إلى سيارة.
- التعيين ينتمي إلى مندوب.
- التعيين ينتمي إلى المستخدم الذي قام بالتسليم.

### `assets`

جدول الأصول والعهد غير السيارات مثل الهاتف أو الجهاز أو أي عهدة.

أهم الحقول:

- `name`: اسم الأصل.
- `type`: نوع الأصل.
- `serial_number`: الرقم التسلسلي.
- `branch_id`: الفرع.
- `value`: القيمة المالية.
- `status`: حالة الأصل.
- `notes`: ملاحظات.

العلاقات:

- الأصل ينتمي إلى فرع.
- الأصل له تعيينات في `asset_assignments`.

### `asset_assignments`

جدول تسليم الأصول للمستخدمين.

أهم الحقول:

- `asset_id`: الأصل.
- `user_id`: المستخدم المستلم.
- `assigned_by_id`: المستخدم الذي قام بالتسليم.
- `assigned_at`: وقت التسليم.
- `received_at`: وقت الاستلام.
- `returned_at`: وقت الإرجاع.
- `handover_notes`, `return_notes`: ملاحظات.

العلاقات:

- التعيين ينتمي إلى أصل.
- التعيين ينتمي إلى مستخدم.
- التعيين ينتمي إلى مستخدم قام بالتسليم.

### `custodies`

جدول عهدة عام polymorphic يغطي السيارات والأصول.

أهم الحقول:

- `custodian_id`: المستخدم المستلم للعهدة.
- `item_type`: نوع العنصر `vehicle` أو `asset`.
- `item_id`: رقم العنصر في جدول السيارات أو الأصول.
- `assigned_by`: المستخدم الذي سلم العهدة.
- `assigned_at`: وقت التسليم.
- `returned_at`: وقت الإرجاع.
- `handover_odometer`: قراءة عداد العربية وقت التسليم، عند استخدام العهدة لعربية.
- `handover_fuel_level`: مستوى البنزين وقت التسليم، عند استخدام العهدة لعربية.
- `receiver_notes`: ملاحظات المستلم لحظة الاستلام.
- `has_receiver_issue`: فلاج سريع يوضح أن المستلم سجل مشكلة وقت الاستلام.
- `condition_on_assign`: حالة العهدة عند التسليم.
- `condition_on_return`: حالة العهدة عند الإرجاع.
- `notes`: ملاحظات.

العلاقات:

- العهدة تنتمي إلى المستخدم المستلم.
- العهدة تنتمي إلى المستخدم الذي سلمها.
- `item_id` علاقة منطقية تعتمد على `item_type` ولا يوجد عليها FK مباشر.
- العهدة يمكن أن يكون لها سجلات تسليم عربية في `vehicle_handovers`.

### `vehicle_handovers`

جدول مخصص لتسجيل كل عملية تسليم واستلام عربية بين مندوب ومندوب، أو من مشرف/أدمن إلى مندوب في أول تسليم من المخزن.

الهدف منه حفظ تاريخ كامل لكل عربية: مين سلمها، مين استلمها، إمتى، وحالتها وقت الاستلام. هذا يحمي المندوب المستلم لو سجل مشكلة في لحظة الاستلام، ويسهل على المشرف فلترة التسليمات التي بها مشاكل.

أهم الحقول:

- `vehicle_id`: العربية التي تم تسليمها.
- `custody_id`: سجل العهدة المرتبط، اختياري لكنه مفيد لربط التسليم بسجل `custodies`.
- `handed_over_by_id`: المستخدم الذي سلم العربية. يمكن أن يكون مندوب سابق، مشرف، أو أدمن.
- `custodian_id`: المستخدم الذي استلم العربية وسيعمل بها في الشفت الجديد.
- `handed_over_at`: تاريخ ووقت التسليم الفعلي.
- `odometer_reading`: قراءة عداد الكيلومترات وقت الاستلام.
- `fuel_level`: مستوى البنزين وقت الاستلام.
- `receiver_notes`: ملاحظات المستلم في نفس لحظة الاستلام، مثل خدش أو عطل أو نقص بنزين.
- `has_issue`: فلاج سريع للفلترة إذا كان التسليم به مشكلة مسجلة.

العلاقات:

- سجل التسليم ينتمي إلى عربية: `VehicleHandover belongsTo Vehicle`.
- سجل التسليم يمكن أن ينتمي إلى عهدة: `VehicleHandover belongsTo Custody`.
- سجل التسليم ينتمي إلى المستخدم الذي سلم: `VehicleHandover belongsTo User as handedOverBy`.
- سجل التسليم ينتمي إلى المستخدم الذي استلم: `VehicleHandover belongsTo User as custodian`.
- العربية لها عدة سجلات تسليم: `Vehicle hasMany VehicleHandover`.

### `delegate_locations`

جدول مواقع المناديب مع معلومات إضافية مثل البطارية.

أهم الحقول:

- `delegate_id`: المندوب.
- `latitude`, `longitude`: الإحداثيات.
- `accuracy`: دقة الموقع.
- `speed`: السرعة.
- `battery_level`: نسبة البطارية.
- `recorded_at`: وقت التسجيل.

العلاقات:

- الموقع ينتمي إلى مندوب.

### `rep_locations`

جدول تتبع مواقع المناديب/المندوبين حسب schema المرفق.

أهم الحقول:

- `user_id`: المستخدم.
- `latitude`, `longitude`: الإحداثيات.
- `accuracy`: الدقة.
- `speed`: السرعة.
- `recorded_at`: وقت التسجيل.

العلاقات:

- الموقع ينتمي إلى مستخدم.

### `routes`

جدول خطوط السير.

أهم الحقول:

- `delegate_id`: المندوب.
- `user_id`: المستخدم حسب schema المرفق.
- `vehicle_id`: السيارة المستخدمة.
- `task_id`: المهمة المرتبطة.
- `started_at`, `start_time`: بداية الخط.
- `ended_at`, `end_time`: نهاية الخط.
- `start_lat`, `start_lng`: نقطة البداية.
- `end_lat`, `end_lng`: نقطة النهاية.
- `distance_km`, `total_distance_km`: المسافة.
- `status`: حالة الخط.

العلاقات:

- الخط ينتمي إلى مندوب.
- الخط ينتمي إلى مستخدم.
- الخط ينتمي إلى سيارة.
- الخط يمكن أن ينتمي إلى مهمة.
- الخط له نقاط في `route_points`.

### `route_points`

نقاط خط السير.

أهم الحقول:

- `route_id`: خط السير.
- `latitude`, `longitude`: الإحداثيات.
- `accuracy`: الدقة.
- `speed`: السرعة.
- `battery_level`: البطارية.
- `sequence`, `sequence_no`: ترتيب النقطة.
- `recorded_at`: وقت التسجيل.

العلاقات:

- النقطة تنتمي إلى خط سير.

### `fuel_logs`

جدول سجلات البنزين.

أهم الحقول:

- `vehicle_id`: السيارة.
- `delegate_id`: المندوب.
- `user_id`: المستخدم الذي سجل التعبئة.
- `liters`: عدد اللترات.
- `price_per_liter`: سعر اللتر.
- `total_cost`: إجمالي التكلفة.
- `station_name`: اسم المحطة.
- `receipt_image_url`, `receipt_image`: صورة الفاتورة.
- `odometer`, `odometer_reading`: العداد وقت التعبئة.
- `approved_by`: المستخدم الذي وافق.
- `fueled_at`, `recorded_at`: وقت التسجيل.

العلاقات:

- السجل ينتمي إلى سيارة.
- السجل ينتمي إلى مندوب.
- السجل ينتمي إلى مستخدم مسجل.
- السجل يمكن أن ينتمي إلى مستخدم موافق.

### `vehicle_checks`

جدول فحص السيارات.

أهم الحقول:

- `vehicle_id`: السيارة.
- `checked_by_id`: المستخدم الذي قام بالفحص.
- `odometer`: العداد.
- `fuel_level`: مستوى الوقود.
- `condition`: حالة السيارة.
- `notes`: ملاحظات.
- `checked_at`: وقت الفحص.

العلاقات:

- الفحص ينتمي إلى سيارة.
- الفحص ينتمي إلى المستخدم الذي فحص.

### `vehicle_status_logs`

جدول سجل حالة السيارة.

أهم الحقول:

- `vehicle_id`: السيارة.
- `status`: الحالة.
- `odometer_reading`: قراءة العداد.
- `reported_by`: المستخدم الذي سجل الحالة.
- `notes`: ملاحظات.
- `recorded_at`: وقت التسجيل.

العلاقات:

- سجل الحالة ينتمي إلى سيارة.
- سجل الحالة ينتمي إلى المستخدم المبلغ.

### `notifications`

جدول الإشعارات.

أهم الحقول:

- `user_id`: المستخدم المستلم.
- `title`: عنوان الإشعار.
- `body`: محتوى الإشعار.
- `type`: نوع الإشعار.
- `data`: بيانات JSON إضافية.
- `is_read`: هل تمت القراءة.
- `read_at`: وقت القراءة.

العلاقات:

- الإشعار ينتمي إلى مستخدم.

### `audit_logs`

جدول سجل العمليات التفصيلي.

أهم الحقول:

- `actor_id`: المستخدم المنفذ.
- `action`: نوع العملية مثل create/update/delete/assign.
- `entity_type`: نوع الكيان.
- `entity_id`: رقم الكيان.
- `old_values`: القيم القديمة.
- `new_values`: القيم الجديدة.
- `ip_address`: IP.
- `user_agent`: المتصفح أو التطبيق.
- `metadata`: بيانات إضافية.

العلاقات:

- السجل ينتمي إلى المستخدم المنفذ.

### `activity_logs`

جدول سجل أحداث عام حسب schema المرفق.

أهم الحقول:

- `user_id`: المستخدم.
- `action`: العملية.
- `module`: القسم.
- `target_type`: نوع الهدف.
- `target_id`: رقم الهدف.
- `old_value`: القيمة القديمة.
- `new_value`: القيمة الجديدة.
- `ip_address`: IP.

العلاقات:

- السجل ينتمي إلى مستخدم.

## Relationship Summary

### RBAC

- `roles` 1-to-many `users`.
- `roles` many-to-many `permissions` من خلال `role_permissions`.
- `permissions` many-to-many `roles` من خلال `role_permissions`.

### Branches and Users

- `branches` many-to-many `users` من خلال `branch_users`.
- `branches` 1-to-many `users` عن طريق `users.branch_id`.
- `branches` belongs-to `users` كمشرف عن طريق `branches.supervisor_id`.
- `users` many-to-many `users` من خلال `supervisor_delegates` لربط المشرفين بالمناديب.

### Tasks

- `tasks.assigned_by_id` يرجع إلى `users.id`.
- `tasks.assigned_to_id` يرجع إلى `users.id`.
- `tasks.branch_id` يرجع إلى `branches.id`.
- `tasks` 1-to-many `task_updates`.
- `tasks` 1-to-many `task_comments`.

### Chat and Messages

- `chats.supervisor_id` و `chats.delegate_id` يرجعان إلى `users`.
- `chats` 1-to-many `chat_messages`.
- `messages.branch_id` يرجع إلى `branches`.
- `messages.sender_id` و `messages.receiver_id` يرجعان إلى `users`.

### Vehicles and Assets

- `vehicles.branch_id` يرجع إلى `branches`.
- `vehicles` 1-to-many `vehicle_assignments`, `vehicle_handovers`, `fuel_logs`, `vehicle_checks`, `vehicle_status_logs`, `routes`.
- `assets.branch_id` يرجع إلى `branches`.
- `assets` 1-to-many `asset_assignments`.
- `custodies` يربط المستخدم بعهدة عامة، والعنصر يحدد بـ `item_type` و `item_id`.
- `vehicle_handovers` يحفظ تسلسل تسليم العربية بين المستخدمين، مع قراءة العداد والبنزين وملاحظات المستلم وفلاج المشاكل.

### Tracking

- `delegate_locations.delegate_id` يرجع إلى `users`.
- `rep_locations.user_id` يرجع إلى `users`.
- `routes` ترتبط بـ `users`, `vehicles`, و `tasks`.
- `routes` 1-to-many `route_points`.

### Logs and Notifications

- `notifications.user_id` يرجع إلى `users`.
- `audit_logs.actor_id` يرجع إلى `users`.
- `activity_logs.user_id` يرجع إلى `users`.
