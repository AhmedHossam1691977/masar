import Joi from "joi";

export const listAuditLogsQuerySchema = {
  query: Joi.object({
    page: Joi.number().integer().positive().allow(null),
    limit: Joi.number().integer().positive().max(100).allow(null),
    sort: Joi.string().trim().allow(null, ""),
    fields: Joi.string().trim().allow(null, ""),
    keyword: Joi.string().trim().allow(null, ""),
    logType: Joi.string().valid("audit", "activity", "all").allow(null),
    userId: Joi.number().integer().positive().allow(null),
    entityType: Joi.string().trim().allow(null, ""),
    entityId: Joi.number().integer().positive().allow(null),
    module: Joi.string().trim().allow(null, ""),
    targetType: Joi.string().trim().allow(null, ""),
    targetId: Joi.number().integer().positive().allow(null),
    dateFrom: Joi.date().iso().allow(null),
    dateTo: Joi.date().iso().allow(null),
  }),
};
