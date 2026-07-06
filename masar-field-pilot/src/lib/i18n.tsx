import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Locale = "en" | "ar";

const STORAGE_KEY = "masar_locale";

type Dict = Record<string, string>;

const en: Dict = {
  "app.name": "Masar",
  "app.tagline": "Fleet & Field Operations",

  "nav.overview": "Overview",
  "nav.operations": "Operations",
  "nav.fleet": "Fleet",
  "nav.fleetAndAssets": "Fleet & Assets",
  "nav.inventory": "Inventory",
  "nav.organization": "Organization",
  "nav.security": "Security",
  "nav.account": "Account",
  "nav.dashboard": "Dashboard",
  "nav.notifications": "Notifications",
  "nav.tasks": "Tasks",
  "nav.orders": "Orders",
  "nav.myOrders": "My Orders",
  "nav.tracking": "Tracking",
  "nav.chat": "Chat",
  "nav.vehicles": "Vehicles",
  "nav.vehicleHandovers": "Vehicle Handovers",
  "nav.myVehicle": "My Vehicle",
  "nav.fuel": "Fuel Logs",
  "nav.assets": "Assets",
  "nav.users": "Users",
  "nav.delegates": "Delegates",
  "nav.branches": "Branches",
  "nav.supervisors": "Supervisors Mappings",
  "nav.delegatesMapping": "Delegates Mappings",
  "nav.organizationSettings": "Organization",
  "nav.roles": "Roles & Permissions",
  "nav.audit": "Audit Logs",
  "nav.profile": "Profile",
  "nav.changePassword": "Change Password",
  "nav.settings": "Settings",

  "auth.signIn": "Sign in",
  "auth.identifier": "Email or phone",
  "auth.password": "Password",
  "auth.rememberMe": "Remember me",
  "auth.forgotPassword": "Forgot password?",
  "auth.signInCta": "Sign in to Masar",
  "auth.welcome": "Welcome back",
  "auth.welcomeSub": "Sign in to access your dashboard.",
  "auth.forgotTitle": "Forgot password",
  "auth.forgotSub": "Enter your email or phone. We will send a reset code.",
  "auth.sendCode": "Send reset code",
  "auth.verifyTitle": "Verify code",
  "auth.verifySub": "Enter the reset code we sent to your account.",
  "auth.resetCode": "Reset code",
  "auth.verifyCta": "Verify code",
  "auth.resetTitle": "Reset password",
  "auth.resetSub": "Choose a new password for your account.",
  "auth.newPassword": "New password",
  "auth.confirmPassword": "Confirm password",
  "auth.resetCta": "Reset password",
  "auth.changePwTitle": "Change password",
  "auth.changePwSub": "Signing out is required after change.",
  "auth.currentPassword": "Current password",
  "auth.changeCta": "Change password",
  "auth.backToLogin": "Back to sign in",
  "auth.checkYourInbox": "If an account exists, a reset code was sent.",
  "auth.passwordMismatch": "Passwords do not match",
  "auth.passwordShort": "Password must be at least 6 characters",
  "auth.identifierRequired": "Email or phone is required",
  "auth.signOut": "Sign out",

  "common.search": "Search",
  "common.loading": "Loading...",
  "common.language": "Language",
  "common.theme": "Theme",
  "common.light": "Light",
  "common.dark": "Dark",
  "common.system": "System",
  "common.comingSoon": "Coming soon",
  "common.moduleStub": "This module will appear here.",
  "common.notPermitted": "You do not have access to this module.",
  "common.any": "Any",
  "common.yes": "Yes",
  "common.no": "No",
  "common.actions": "Actions",
  "common.applyFilters": "Apply filters",
  "common.clear": "Clear",
  "common.add": "Add",
  "common.create": "Create",
  "common.update": "Update",
  "common.details": "Details",
  "common.edit": "Edit",
  "common.delete": "Delete",
  "common.back": "Back",
  "common.saving": "Saving...",
  "common.loadingRows": "Loading...",
  "common.noRecords": "No records found.",
  "common.requestFailed": "Request failed",
  "common.loadFailed": "Failed to load data",
  "common.detailFailed": "Failed to load detail",
  "common.deleteConfirm": "Delete this record?",

  "dash.title": "Dashboard",
  "dash.hello": "Hello",
  "dash.roleView": "role view",
  "dash.totalUsers": "Total users",
  "dash.totalDelegates": "Total delegates",
  "dash.totalSupervisors": "Total supervisors",
  "dash.activeTasks": "Active tasks",
  "dash.vehiclesInService": "Vehicles in service",
  "dash.pendingFuel": "Pending fuel requests",
  "dash.activeAssets": "Active assets",
  "dash.todayTracking": "Today's tracking activity",
  "dash.recent": "Recent activity",
  "dash.noNotifs": "No notifications yet.",
  "dash.noTasks": "No tasks assigned yet.",
  "dash.noTracking": "No tracking activity today.",
};

const ar: Dict = {
  "app.name": "مسار",
  "app.tagline": "إدارة الأسطول والعمليات الميدانية",

  "nav.overview": "نظرة عامة",
  "nav.operations": "العمليات",
  "nav.fleet": "الأسطول",
  "nav.fleetAndAssets": "الأسطول والعهد",
  "nav.inventory": "المخزون",
  "nav.organization": "المؤسسة",
  "nav.security": "الأمان",
  "nav.account": "الحساب",
  "nav.dashboard": "لوحة التحكم",
  "nav.notifications": "الإشعارات",
  "nav.tasks": "المهام",
  "nav.orders": "Orders",
  "nav.myOrders": "My Orders",
  "nav.tracking": "التتبع",
  "nav.chat": "المحادثة",
  "nav.vehicles": "المركبات",
  "nav.vehicleHandovers": "استلام المركبات",
  "nav.myVehicle": "مركبتي",
  "nav.fuel": "سجلات الوقود",
  "nav.assets": "الأصول",
  "nav.users": "المستخدمون",
  "nav.delegates": "المناديب",
  "nav.branches": "الفروع",
  "nav.supervisors": "المشرفين",
  "nav.delegatesMapping": "المناديب",
  "nav.organizationSettings": "المؤسسة",
  "nav.roles": "الأدوار والصلاحيات",
  "nav.audit": "سجلات التدقيق",
  "nav.profile": "الملف الشخصي",
  "nav.changePassword": "تغيير كلمة المرور",
  "nav.settings": "الإعدادات",

  "auth.signIn": "تسجيل الدخول",
  "auth.identifier": "البريد الإلكتروني أو الهاتف",
  "auth.password": "كلمة المرور",
  "auth.rememberMe": "تذكرني",
  "auth.forgotPassword": "نسيت كلمة المرور؟",
  "auth.signInCta": "تسجيل الدخول إلى مسار",
  "auth.welcome": "أهلا بعودتك",
  "auth.welcomeSub": "سجل الدخول للوصول إلى لوحة التحكم.",
  "auth.forgotTitle": "نسيت كلمة المرور",
  "auth.forgotSub": "أدخل بريدك أو هاتفك وسنرسل رمز إعادة التعيين.",
  "auth.sendCode": "إرسال الرمز",
  "auth.verifyTitle": "تأكيد الرمز",
  "auth.verifySub": "أدخل رمز إعادة التعيين الذي أرسلناه إلى حسابك.",
  "auth.resetCode": "رمز إعادة التعيين",
  "auth.verifyCta": "تأكيد الرمز",
  "auth.resetTitle": "إعادة تعيين كلمة المرور",
  "auth.resetSub": "اختر كلمة مرور جديدة لحسابك.",
  "auth.newPassword": "كلمة المرور الجديدة",
  "auth.confirmPassword": "تأكيد كلمة المرور",
  "auth.resetCta": "إعادة التعيين",
  "auth.changePwTitle": "تغيير كلمة المرور",
  "auth.changePwSub": "سيتم تسجيل خروجك بعد التغيير.",
  "auth.currentPassword": "كلمة المرور الحالية",
  "auth.changeCta": "تغيير كلمة المرور",
  "auth.backToLogin": "العودة لتسجيل الدخول",
  "auth.checkYourInbox": "إذا كان الحساب موجودا، فقد تم إرسال رمز إعادة التعيين.",
  "auth.passwordMismatch": "كلمتا المرور غير متطابقتين",
  "auth.passwordShort": "يجب ألا تقل كلمة المرور عن 6 أحرف",
  "auth.identifierRequired": "البريد أو الهاتف مطلوب",
  "auth.signOut": "تسجيل الخروج",

  "common.search": "بحث",
  "common.loading": "جاري التحميل...",
  "common.language": "اللغة",
  "common.theme": "المظهر",
  "common.light": "فاتح",
  "common.dark": "داكن",
  "common.system": "النظام",
  "common.comingSoon": "قريبا",
  "common.moduleStub": "ستظهر هذه الوحدة هنا.",
  "common.notPermitted": "ليس لديك صلاحية الوصول إلى هذه الوحدة.",
  "common.any": "أي قيمة",
  "common.yes": "نعم",
  "common.no": "لا",
  "common.actions": "الإجراءات",
  "common.applyFilters": "تطبيق الفلاتر",
  "common.clear": "مسح",
  "common.add": "إضافة",
  "common.create": "إنشاء",
  "common.update": "تحديث",
  "common.details": "التفاصيل",
  "common.edit": "تعديل",
  "common.delete": "حذف",
  "common.back": "رجوع",
  "common.saving": "جاري الحفظ...",
  "common.loadingRows": "جاري التحميل...",
  "common.noRecords": "لا توجد سجلات.",
  "common.requestFailed": "فشل الطلب",
  "common.loadFailed": "فشل تحميل البيانات",
  "common.detailFailed": "فشل تحميل التفاصيل",
  "common.deleteConfirm": "هل تريد حذف هذا السجل؟",

  "dash.title": "لوحة التحكم",
  "dash.hello": "مرحبا",
  "dash.roleView": "عرض الدور",
  "dash.totalUsers": "إجمالي المستخدمين",
  "dash.totalDelegates": "إجمالي المناديب",
  "dash.totalSupervisors": "إجمالي المشرفين",
  "dash.activeTasks": "المهام النشطة",
  "dash.vehiclesInService": "المركبات في الخدمة",
  "dash.pendingFuel": "طلبات الوقود المعلقة",
  "dash.activeAssets": "الأصول النشطة",
  "dash.todayTracking": "نشاط التتبع اليوم",
  "dash.recent": "النشاط الأخير",
  "dash.noNotifs": "لا توجد إشعارات بعد.",
  "dash.noTasks": "لا توجد مهام مسندة بعد.",
  "dash.noTracking": "لا يوجد نشاط تتبع اليوم.",
};

const phraseAr: Dict = {
  Dashboard: "لوحة التحكم",
  Notifications: "الإشعارات",
  Tasks: "المهام",
  Tracking: "التتبع",
  Chat: "المحادثة",
  Vehicles: "المركبات",
  "Fuel Logs": "سجلات الوقود",
  Assets: "الأصول",
  Users: "المستخدمون",
  Branches: "الفروع",
  "Supervisor Delegates": "المشرفون والمناديب",
  Organization: "المؤسسة",
  "Roles & Permissions": "الأدوار والصلاحيات",
  "Audit Logs": "سجلات التدقيق",
  Profile: "الملف الشخصي",
  Settings: "الإعدادات",
  "Change Password": "تغيير كلمة المرور",

  "Vehicle Handovers": "استلام المركبات",
  "My Vehicle": "مركبتي",
  Custodian: "الحائز",
  "Review and accept vehicle custody transfers sent to you.": "مراجعة واعتماد طلبات نقل عهدة السيارات المرسلة إليك.",
  "Confirm & Accept": "تأكيد واستلام",
  "Confirm Reject": "تأكيد الرفض",
  "Vehicle Photo": "صورة المركبة",
  "Receiver Notes": "ملاحظات الاستلام",
  "No pending vehicle handovers.": "لا توجد طلبات معلقة لنقل العهدة.",
  "Accept Handover": "قبول العهدة",
  "Reject Handover": "رفض العهدة",

  "Manage branch assets, assignment state, and inventory status.": "إدارة أصول الفروع وحالة العهد والمخزون.",
  "Manage application users, roles, branches, and account state.": "إدارة مستخدمي التطبيق والأدوار والفروع وحالة الحساب.",
  "Manage fleet vehicles, status, and custody history.": "إدارة مركبات الأسطول والحالة وسجل العهد.",
  "Create, filter, edit, cancel, reassign, and update task status.": "إنشاء المهام وتصفيتها وتعديلها وإلغاؤها وإعادة إسنادها وتحديث حالتها.",
  "Manage organization branches, supervisors, and branch memberships.": "إدارة الفروع والمشرفين وعضويات الفروع.",
  "Review application audit trail and operational activity.": "مراجعة سجل التدقيق والنشاط التشغيلي.",
  "Manage roles, permissions, and access control.": "إدارة الأدوار والصلاحيات والتحكم في الوصول.",
  "Link supervisors with delegates and manage active assignments.": "ربط المشرفين بالمناديب وإدارة التكليفات النشطة.",
  "Manage fuel logs, approvals, and rejection reasons.": "إدارة سجلات الوقود والموافقات وأسباب الرفض.",
  "Create, edit, approve, reject, and upload receipt images.": "إنشاء وتعديل واعتماد ورفض سجلات الوقود ورفع صور الإيصالات.",
  "Current user notifications with read-state actions.": "إشعارات المستخدم الحالي مع إجراءات حالة القراءة.",
  "HTTP-only tracking views. Manual refresh, no Socket.IO.": "شاشات تتبع عبر HTTP فقط مع تحديث يدوي بدون Socket.IO.",
  "HTTP chat surface only. Use manual refresh; no Socket.IO is used here.": "واجهة محادثة عبر HTTP فقط. استخدم التحديث اليدوي بدون Socket.IO.",
  "Single organization profile. Uses PATCH when a record exists, POST when none exists.": "ملف مؤسسة واحد. يستخدم PATCH عند وجود سجل وPOST عند عدم وجوده.",
  "Failed to load dashboard statistics": "فشل تحميل إحصائيات لوحة التحكم",
  "People coverage": "تغطية الأفراد",
  "Field team": "الفريق الميداني",
  "Pending and in progress": "معلق وقيد التنفيذ",
  "Assigned or in use": "مسند أو قيد الاستخدام",
  "Needs approval": "بحاجة إلى اعتماد",
  "Branch inventory": "مخزون الفروع",
  "Location signals": "إشارات المواقع",
  "Supervision layer": "طبقة الإشراف",
  "Live from /api/v1": "بيانات مباشرة من /api/v1",
  "Operations pulse": "نبض العمليات",
  "Fleet status": "حالة الأسطول",
  "Tasks by status": "المهام حسب الحالة",
  "Priority mix": "توزيع الأولويات",
  "Fuel queue": "قائمة الوقود",
  "Latest tasks": "آخر المهام",
  "Latest fuel logs": "آخر سجلات الوقود",
  "No fuel logs yet.": "لا توجد سجلات وقود بعد.",
  Count: "العدد",
  Details: "التفاصيل",
  Breakdown: "التقسيم",
  "Click for details": "اضغط لعرض التفاصيل",
  "No details available": "لا توجد تفاصيل متاحة",
  "Select a delegate to view details and location": "اختر مندوباً لعرض التفاصيل والموقع على الخريطة",
  "Select a supervisor to view details and location": "اختر مشرفاً لعرض التفاصيل والموقع على الخريطة",
  "Supervisors List": "قائمة المشرفين",
  "Supervisors": "المشرفين",
  "Supervised Branches": "الفروع الخاضعة للإشراف",
  "Current location": "الموقع الحالي المكتشف",
  "Last ping received": "توقيت آخر إشارة موقع",
  "No location signals received today for this delegate": "لا توجد إشارات موقع مسجلة اليوم لهذا المندوب",
  "No active tasks found.": "لا توجد مهام نشطة حالياً لهذا الفرع.",
  "Showing live locations of all active field representatives on the map.": "المواقع الحية لجميع مناديب الميدان النشطين التابعين لك.",
  "No active locations to display on map right now.": "لا توجد مواقع نشطة حالياً للمناديب.",
  "Active tasks": "المهام النشطة",
  "Today's tracking": "تتبع المناديب اليوم",
  "Delegates": "المناديب والمندوبون",
  Total: "الإجمالي",
  Value: "القيمة",
  Primary: "الرئيسي",
  Secondary: "الثانوي",
  "Plate Number": "رقم اللوحة",
  "Approval Status": "حالة الاعتماد",
  "Assigned To": "مسند إلى",
  "Station Name": "اسم المحطة",
  "Created At": "تاريخ الإنشاء",
  "Updated At": "تاريخ التحديث",

  ID: "المعرف",
  Name: "الاسم",
  Email: "البريد الإلكتروني",
  Phone: "الهاتف",
  Role: "الدور",
  Branch: "الفرع",
  Status: "الحالة",
  Page: "الصفحة",
  Limit: "الحد",
  Keyword: "كلمة البحث",
  Sort: "الترتيب",
  Fields: "الحقول",
  Type: "النوع",
  Serial: "الرقم التسلسلي",
  "Serial number": "الرقم التسلسلي",
  "Branch ID": "معرف الفرع",
  "Role ID": "معرف الدور",
  "Assigned by ID": "معرف المسند",
  "Assigned to ID": "معرف المستلم",
  "Assigned to": "مسند إلى",
  "Include deleted": "تضمين المحذوف",
  "Active only": "النشط فقط",
  Active: "نشط",
  Blocked: "محظور",
  Password: "كلمة المرور",
  "National ID": "الرقم القومي",
  "Profile image URL": "رابط صورة الملف الشخصي",
  Title: "العنوان",
  Description: "الوصف",
  Priority: "الأولوية",
  "Due date": "تاريخ الاستحقاق",
  "Location address": "عنوان الموقع",
  Latitude: "خط العرض",
  Longitude: "خط الطول",
  Plate: "اللوحة",
  "Plate number": "رقم اللوحة",
  Brand: "الماركة",
  Model: "الموديل",
  Year: "السنة",
  Color: "اللون",
  "Current odometer": "عداد الكيلومترات الحالي",
  Odometer: "العداد",
  Notes: "ملاحظات",
  "Fuel level": "مستوى الوقود",
  "Total cost": "إجمالي التكلفة",
  Station: "المحطة",
  "Station name": "اسم المحطة",
  "Approval status": "حالة الموافقة",
  "Vehicle ID": "معرف المركبة",
  "User ID": "معرف المستخدم",
  "Receiver ID": "معرف المستلم",
  "Sender ID": "معرف المرسل",
  "Route ID": "معرف المسار",
  "Task ID": "معرف المهمة",
  "Date from": "من تاريخ",
  "Date to": "إلى تاريخ",
  From: "من",
  To: "إلى",
  Filters: "الفلاتر",
  Records: "سجل",
  "Narrow results without leaving the page": "تصفية النتائج بدون مغادرة الصفحة",
  Apply: "تطبيق",
  Refresh: "تحديث",
  "Refresh latest": "تحديث الأحدث",
  "Refresh routes": "تحديث المسارات",
  "Mark all read": "تعليم الكل كمقروء",
  "Mark read": "تعليم كمقروء",
  "Read filter": "فلتر القراءة",
  All: "الكل",
  Unread: "غير مقروء",
  Read: "مقروء",
  Body: "المحتوى",
  Created: "تاريخ الإنشاء",
  Vehicle: "المركبة",
  User: "المستخدم",
  Liters: "اللترات",
  Receipt: "الإيصال",
  Uploaded: "تم الرفع",
  Approve: "اعتماد",
  Reject: "رفض",
  "Cancel edit": "إلغاء التعديل",
  "Confirm reject": "تأكيد الرفض",
  "Rejection reason": "سبب الرفض",
  "Create fuel log": "إنشاء سجل وقود",
  "Edit fuel log": "تعديل سجل الوقود",
  "Reject fuel log": "رفض سجل الوقود",
  "Fuel log updated.": "تم تحديث سجل الوقود.",
  "Fuel log created.": "تم إنشاء سجل الوقود.",
  "Fuel log approved.": "تم اعتماد سجل الوقود.",
  "Fuel log rejected.": "تم رفض سجل الوقود.",
  "Failed to load fuel logs": "فشل تحميل سجلات الوقود",
  "No fuel logs found.": "لا توجد سجلات وقود.",
  "Save failed": "فشل الحفظ",
  "Reject failed": "فشل الرفض",
  "Price per liter": "السعر لكل لتر",
  "Odometer reading": "قراءة العداد",
  "Fueled at": "تاريخ التزويد",
  "Recorded at": "تاريخ التسجيل",
  "Receipt image": "صورة الإيصال",
  "Tax number": "الرقم الضريبي",
  "Commercial register": "السجل التجاري",
  "Edit organization": "تعديل المؤسسة",
  "Create organization": "إنشاء المؤسسة",
  "Save organization": "حفظ المؤسسة",
  "Save with PUT": "حفظ باستخدام PUT",
  "Save with PATCH": "حفظ باستخدام PATCH",
  "Organization replaced.": "تم استبدال بيانات المؤسسة.",
  "Organization updated.": "تم تحديث بيانات المؤسسة.",
  "Organization created.": "تم إنشاء المؤسسة.",
  "Failed to load organization": "فشل تحميل المؤسسة",
  "Notification marked as read.": "تم تعليم الإشعار كمقروء.",
  "All notifications marked as read.": "تم تعليم كل الإشعارات كمقروءة.",
  "Failed to load notifications": "فشل تحميل الإشعارات",
  "Failed to mark notification read": "فشل تعليم الإشعار كمقروء",
  "Failed to mark all notifications read": "فشل تعليم كل الإشعارات كمقروءة",
  "No notifications found.": "لا توجد إشعارات.",
  "Super Admin": "سوبر أدمن",
  "superadmin": "سوبر أدمن",
  "Admin": "مدير",
  "admin": "مدير",
  Supervisor: "المشرف",
  "supervisor": "المشرف",
  Delegate: "المندوب",
  "Representative": "مندوب",
  "representative": "مندوب",
  "Supervisor ID": "معرف المشرف",
  "Delegate ID": "معرف المندوب",
  "Is active": "نشط",
  "Created at": "تاريخ الإنشاء",
  "Last login": "آخر دخول",

  Actions: "الإجراءات",
  Edit: "تعديل",
  Delete: "حذف",
  Create: "إنشاء",
  Update: "تحديث",
  "Soft delete": "حذف ناعم",
  "Hard delete": "حذف نهائي",
  Reassign: "إعادة إسناد",
  Cancel: "إلغاء",
  Open: "فتح",
  Message: "الرسالة",
  Attachment: "المرفق",
  Sender: "المرسل",
  Receiver: "المستلم",
  Sent: "تاريخ الإرسال",
  Conversations: "المحادثات",
  "Direct Messages": "الرسائل المباشرة",
  "Get or create conversation": "جلب أو إنشاء محادثة",
  "Send direct message": "إرسال رسالة مباشرة",
  "Create / open": "إنشاء / فتح",
  "Send direct": "إرسال مباشر",
  "Load thread": "تحميل المحادثة",
  "Last message": "آخر رسالة",
  "No conversations found.": "لا توجد محادثات.",
  "No direct messages found.": "لا توجد رسائل مباشرة.",
  "Load a direct thread with senderId and receiverId query params.": "حمّل محادثة مباشرة باستخدام معرف المرسل ومعرف المستلم.",
  "Conversation ready.": "المحادثة جاهزة.",
  "Direct message sent.": "تم إرسال الرسالة المباشرة.",
  "Failed to load chat data": "فشل تحميل بيانات المحادثة",
  "Failed to create conversation": "فشل إنشاء المحادثة",
  "Failed to send direct message": "فشل إرسال الرسالة المباشرة",
  "Failed to load direct messages": "فشل تحميل الرسائل المباشرة",
  "Submit location": "إرسال الموقع",
  "Start route": "بدء المسار",
  "Append route point": "إضافة نقطة للمسار",
  "Append point": "إضافة نقطة",
  "End route": "إنهاء المسار",
  "Latest delegate locations": "آخر مواقع المناديب",
  "Delegate detail": "تفاصيل المندوب",
  "Delegate location history": "سجل مواقع المندوب",
  "Route history": "سجل المسارات",
  Accuracy: "الدقة",
  Speed: "السرعة",
  Battery: "البطارية",
  "Battery level": "مستوى البطارية",
  Recorded: "وقت التسجيل",
  Started: "بدأ",
  Ended: "انتهى",
  Distance: "المسافة",
  "Start latitude": "خط عرض البداية",
  "Start longitude": "خط طول البداية",
  "End latitude": "خط عرض النهاية",
  "End longitude": "خط طول النهاية",
  "Load delegate": "تحميل المندوب",
  "Load routes": "تحميل المسارات",
  "No latest locations found.": "لا توجد مواقع حديثة.",
  "Load a delegate to see history.": "حمّل مندوبا لعرض السجل.",
  "No routes found.": "لا توجد مسارات.",
  "Location submitted.": "تم إرسال الموقع.",
  "Route started.": "تم بدء المسار.",
  "Route point appended.": "تمت إضافة نقطة للمسار.",
  "Route ended.": "تم إنهاء المسار.",
  "Failed to load latest delegate locations": "فشل تحميل آخر مواقع المناديب",
  "Failed to load route history": "فشل تحميل سجل المسارات",
  "Failed to load delegate tracking detail": "فشل تحميل تفاصيل تتبع المندوب",
  "Failed to submit location": "فشل إرسال الموقع",
  "Failed to start route": "فشل بدء المسار",
  "Failed to append route point": "فشل إضافة نقطة للمسار",
  "Failed to end route": "فشل إنهاء المسار",
  Back: "رجوع",
  Clear: "مسح",
  Add: "إضافة",
  "Apply filters": "تطبيق الفلاتر",
  "No records found.": "لا توجد سجلات.",
  "Loading...": "جاري التحميل...",
  "Saving...": "جاري الحفظ...",
  "Request failed": "فشل الطلب",
  "Failed to load data": "فشل تحميل البيانات",
  "Failed to load detail": "فشل تحميل التفاصيل",
  "Create Assets": "إنشاء أصل",
  "Create Users": "إنشاء مستخدم",
  "Create Vehicles": "إنشاء مركبة",
  "Create Tasks": "إنشاء مهمة",
  Any: "أي قيمة",
  Yes: "نعم",
  No: "لا",

  active: "نشط",
  inactive: "غير نشط",
  suspended: "معلق",
  available: "متاح",
  assigned: "مسند",
  in_use: "قيد الاستخدام",
  returned: "مرتجع",
  maintenance: "صيانة",
  lost: "مفقود",
  damaged: "تالف",
  out_of_service: "خارج الخدمة",
  pending: "معلق",
  in_progress: "قيد التنفيذ",
  done: "منجز",
  completed: "مكتمل",
  cancelled: "ملغي",
  low: "منخفض",
  medium: "متوسط",
  high: "عال",
  urgent: "عاجل",
  approved: "موافق عليه",
  rejected: "مرفوض",

};

const dicts: Record<Locale, Dict> = { en, ar };
const phraseDicts: Record<Locale, Dict> = { en: {}, ar: phraseAr };

const normalizePhrase = (value: string) => value.replace(/\s+/g, " ").trim();

const translatePhrase = (locale: Locale, value: string) => {
  if (locale === "en") return value;
  const normalized = normalizePhrase(value);
  const exact = phraseDicts[locale][normalized];
  if (exact) return exact;

  const dynamicPatterns: Array<[RegExp, (match: RegExpMatchArray) => string]> = [
    [/^Edit #(.+)$/, (match) => `تعديل #${match[1]}`],
    [/^Edit fuel log #(.+)$/, (match) => `تعديل سجل الوقود #${match[1]}`],
    [/^Reject fuel log #(.+)$/, (match) => `رفض سجل الوقود #${match[1]}`],
    [/^Approve fuel log #(.+)\?$/, (match) => `اعتماد سجل الوقود #${match[1]}؟`],
    [/^Delete fuel log #(.+)\?$/, (match) => `حذف سجل الوقود #${match[1]}؟`],
    [/^Loaded delegate #(.+)\.$/, (match) => `تم تحميل المندوب #${match[1]}.`],
  ];

  for (const [pattern, translate] of dynamicPatterns) {
    const match = normalized.match(pattern);
    if (match) return translate(match);
  }

  return value;
};

const translatableAttributes = ["placeholder", "aria-label", "title"] as const;

const translateDom = (root: ParentNode, locale: Locale) => {
  if (locale === "en" || typeof document === "undefined") return;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent || ["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "OPTION"].includes(parent.tagName)) {
        return NodeFilter.FILTER_REJECT;
      }

      return normalizePhrase(node.textContent || "") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });

  const textNodes: Text[] = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode as Text);

  for (const node of textNodes) {
    const current = node.textContent || "";
    const translated = translatePhrase(locale, current);
    if (translated !== current) node.textContent = current.replace(normalizePhrase(current), translated);
  }

  if (root instanceof Element || root instanceof Document) {
    const elements = root instanceof Element ? [root, ...root.querySelectorAll("*")] : [...root.querySelectorAll("*")];
    for (const element of elements) {
      for (const attr of translatableAttributes) {
        const value = element.getAttribute(attr);
        if (!value) continue;
        const translated = translatePhrase(locale, value);
        if (translated !== value) element.setAttribute(attr, translated);
      }
    }
  }
};

interface I18nContextValue {
  locale: Locale;
  dir: "ltr" | "rtl";
  t: (key: string, fallback?: string) => string;
  tr: (value: string) => string;
  setLocale: (l: Locale) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem(STORAGE_KEY) as Locale | null;
    if (saved === "en" || saved === "ar") setLocaleState(saved);
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
    document.documentElement.classList.toggle("font-arabic", locale === "ar");

    translateDom(document.body, locale);
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === "characterData") {
          const parent = mutation.target.parentElement;
          if (parent) translateDom(parent, locale);
        }

        if (mutation.type === "attributes" && mutation.target instanceof Element) {
          translateDom(mutation.target, locale);
        }

        for (const node of mutation.addedNodes) {
          if (node instanceof Element || node instanceof Text) {
            translateDom(node instanceof Text ? node.parentElement || document.body : node, locale);
          }
        }
      }
    });

    observer.observe(document.body, {
      attributes: true,
      attributeFilter: [...translatableAttributes],
      characterData: true,
      childList: true,
      subtree: true,
    });
    return () => observer.disconnect();
  }, [locale]);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    if (typeof window !== "undefined") window.localStorage.setItem(STORAGE_KEY, l);
  }, []);

  const t = useCallback(
    (key: string, fallback?: string) => dicts[locale][key] ?? dicts.en[key] ?? (fallback ? translatePhrase(locale, fallback) : key),
    [locale],
  );

  const tr = useCallback((value: string) => translatePhrase(locale, value), [locale]);

  const value = useMemo<I18nContextValue>(
    () => ({ locale, dir: locale === "ar" ? "rtl" : "ltr", t, tr, setLocale }),
    [locale, t, tr, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
