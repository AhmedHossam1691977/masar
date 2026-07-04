import { Op } from "sequelize";
import { ActivityLog, AuditLog, User } from "../../../database/models/index.js";
import { ApiFeatures } from "../../utils/apiFeatures.js";

const userPreviewAttributes = ["id", "name", "email", "phone", "profileImage"];

const applyDateRange = (where, fieldName, query) => {
  if (!query.dateFrom && !query.dateTo) {
    return;
  }

  where[fieldName] = {};

  if (query.dateFrom) {
    where[fieldName][Op.gte] = new Date(query.dateFrom);
  }

  if (query.dateTo) {
    where[fieldName][Op.lte] = new Date(query.dateTo);
  }
};

const mapAuditLog = (log) => ({
  source: "audit",
  ...log.toJSON(),
});

const mapActivityLog = (log) => ({
  source: "activity",
  ...log.toJSON(),
});

export const allAuditLogs = async (req, res, next) => {
  try {
    const logType = req.query.logType || "all";

    if (logType === "audit") {
      const apiFeatures = new ApiFeatures(req.query, AuditLog).fields().search(["action", "entityType"]).filter().sort().pagination();

      if (req.query.userId) {
        apiFeatures.queryOptions.where.actorId = req.query.userId;
      }

      if (req.query.entityType) {
        apiFeatures.queryOptions.where.entityType = req.query.entityType;
      }

      if (req.query.entityId) {
        apiFeatures.queryOptions.where.entityId = req.query.entityId;
      }

      applyDateRange(apiFeatures.queryOptions.where, "createdAt", req.query);

      if (!apiFeatures.queryOptions.order.length) {
        apiFeatures.queryOptions.order = [["createdAt", "DESC"]];
      }

      const { count, rows } = await AuditLog.findAndCountAll({
        ...apiFeatures.getOptions(),
        include: [{ model: User, as: "actor", required: false, attributes: userPreviewAttributes }],
      });

      return res.status(200).json({
        meta: {
          status: 200,
          success: true,
          ...apiFeatures.getPaginationMeta(count),
        },
        data: {
          length: rows.length,
          logs: rows.map(mapAuditLog),
        },
      });
    }

    if (logType === "activity") {
      const apiFeatures = new ApiFeatures(req.query, ActivityLog).fields().search(["action", "module", "targetType"]).filter().sort().pagination();

      if (req.query.userId) {
        apiFeatures.queryOptions.where.userId = req.query.userId;
      }

      if (req.query.module) {
        apiFeatures.queryOptions.where.module = req.query.module;
      }

      if (req.query.targetType) {
        apiFeatures.queryOptions.where.targetType = req.query.targetType;
      }

      if (req.query.targetId) {
        apiFeatures.queryOptions.where.targetId = req.query.targetId;
      }

      applyDateRange(apiFeatures.queryOptions.where, "createdAt", req.query);

      if (!apiFeatures.queryOptions.order.length) {
        apiFeatures.queryOptions.order = [["createdAt", "DESC"]];
      }

      const { count, rows } = await ActivityLog.findAndCountAll({
        ...apiFeatures.getOptions(),
        include: [{ model: User, as: "user", required: false, attributes: userPreviewAttributes }],
      });

      return res.status(200).json({
        meta: {
          status: 200,
          success: true,
          ...apiFeatures.getPaginationMeta(count),
        },
        data: {
          length: rows.length,
          logs: rows.map(mapActivityLog),
        },
      });
    }

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const offset = (page - 1) * limit;

    const auditWhere = {};
    const activityWhere = {};

    if (req.query.userId) {
      auditWhere.actorId = req.query.userId;
      activityWhere.userId = req.query.userId;
    }

    if (req.query.entityType) {
      auditWhere.entityType = req.query.entityType;
    }

    if (req.query.entityId) {
      auditWhere.entityId = req.query.entityId;
    }

    if (req.query.module) {
      activityWhere.module = req.query.module;
    }

    if (req.query.targetType) {
      activityWhere.targetType = req.query.targetType;
    }

    if (req.query.targetId) {
      activityWhere.targetId = req.query.targetId;
    }

    applyDateRange(auditWhere, "createdAt", req.query);
    applyDateRange(activityWhere, "createdAt", req.query);

    const [auditLogs, activityLogs] = await Promise.all([
      AuditLog.findAll({
        where: auditWhere,
        include: [{ model: User, as: "actor", required: false, attributes: userPreviewAttributes }],
        order: [["createdAt", "DESC"]],
      }),
      ActivityLog.findAll({
        where: activityWhere,
        include: [{ model: User, as: "user", required: false, attributes: userPreviewAttributes }],
        order: [["createdAt", "DESC"]],
      }),
    ]);

    const mergedLogs = [...auditLogs.map(mapAuditLog), ...activityLogs.map(mapActivityLog)].sort(
      (firstLog, secondLog) => new Date(secondLog.createdAt).getTime() - new Date(firstLog.createdAt).getTime()
    );

    const paginatedLogs = mergedLogs.slice(offset, offset + limit);
    const totalItems = mergedLogs.length;
    const totalPages = Math.ceil(totalItems / limit) || 1;

    return res.status(200).json({
      meta: {
        status: 200,
        success: true,
        page,
        limit,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
      data: {
        length: paginatedLogs.length,
        logs: paginatedLogs,
      },
    });
  } catch (error) {
    return next(error);
  }
};
