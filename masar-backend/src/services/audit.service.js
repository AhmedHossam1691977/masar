import { ActivityLog, AuditLog } from "../../database/models/index.js";

const AUDIT_ACTIONS = new Set(["create", "update", "delete", "assign", "login", "logout", "other"]);
const MUTATING_ACTIONS = new Set([
  "create",
  "created",
  "update",
  "updated",
  "delete",
  "deleted",
  "assign",
  "assigned",
  "return",
  "returned",
  "approve",
  "approved",
  "reject",
  "rejected",
  "handover",
  "status_log",
  "status_update",
  "check",
  "checked",
  "cancel",
  "cancelled",
  "replace",
  "replaced",
  "route_started",
  "route_points_appended",
  "route_ended",
  "task_comment_updated",
  "task_comment_deleted",
]);

const AUDIT_ACTION_ALIASES = {
  created: "create",
  updated: "update",
  deleted: "delete",
  assigned: "assign",
  return: "assign",
  returned: "assign",
  approve: "update",
  approved: "update",
  reject: "update",
  rejected: "update",
  handover: "assign",
  status_log: "create",
  status_update: "update",
  check: "create",
  checked: "create",
  cancel: "update",
  cancelled: "update",
  replace: "update",
  replaced: "update",
  route_started: "create",
  route_points_appended: "update",
  route_ended: "update",
  task_comment_updated: "update",
  task_comment_deleted: "delete",
};

const normalizeAuditAction = (action) => {
  const normalized = String(action || "other").toLowerCase();
  const mappedAction = AUDIT_ACTION_ALIASES[normalized] || normalized;

  return AUDIT_ACTIONS.has(mappedAction) ? mappedAction : "other";
};

const getIpAddress = (req) => {
  const forwardedFor = req.headers?.["x-forwarded-for"];

  if (Array.isArray(forwardedFor)) {
    return forwardedFor[0] || req.ip || null;
  }

  return forwardedFor?.split(",")[0]?.trim() || req.ip || null;
};

const normalizeValue = (value) => {
  if (value === undefined) {
    return null;
  }

  if (value?.toJSON) {
    return value.toJSON();
  }

  return value;
};

const valuesDiffer = (oldValue, newValue) => JSON.stringify(normalizeValue(oldValue)) !== JSON.stringify(normalizeValue(newValue));

export const logActivity = async (
  req,
  { action, module, targetType = null, targetId = null, oldValue = null, newValue = null, metadata = null } = {},
  options = {}
) => {
  const normalizedOldValue = normalizeValue(oldValue);
  const normalizedNewValue = normalizeValue(newValue);
  const userId = req.user?.id ?? null;
  const ipAddress = getIpAddress(req);
  const transaction = options.transaction;

  const activityLog = await ActivityLog.create(
    {
      userId,
      action,
      module,
      targetType,
      targetId,
      oldValue: normalizedOldValue,
      newValue: normalizedNewValue,
      ipAddress,
    },
    { transaction }
  );

  const normalizedAction = String(action || "").toLowerCase();
  const shouldWriteAudit =
    options.audit !== false && MUTATING_ACTIONS.has(normalizedAction) && valuesDiffer(normalizedOldValue, normalizedNewValue);

  if (!shouldWriteAudit) {
    return { activityLog, auditLog: null };
  }

  const auditLog = await AuditLog.create(
    {
      actorId: userId,
      action: normalizeAuditAction(normalizedAction),
      entityType: targetType || module,
      entityId: targetId,
      oldValues: normalizedOldValue,
      newValues: normalizedNewValue,
      ipAddress,
      userAgent: req.headers?.["user-agent"] || null,
      metadata,
    },
    { transaction }
  );

  return { activityLog, auditLog };
};

export default logActivity;
