import Joi from "joi";

const id = Joi.number().integer().positive().required();

export const taskIdSchema = {
  params: Joi.object({ id }),
};

export const taskCommentIdSchema = {
  params: Joi.object({
    taskId: id,
    commentId: id,
  }),
};

export const listTasksQuerySchema = {
  query: Joi.object({
    page: Joi.number().integer().positive().allow(null),
    limit: Joi.number().integer().positive().max(100).allow(null),
    sort: Joi.string().trim().allow(null, ""),
    fields: Joi.string().trim().allow(null, ""),
    keyword: Joi.string().trim().allow(null, ""),
    assignedById: Joi.number().integer().positive().allow(null),
    assignedToId: Joi.number().integer().positive().allow(null),
    branchId: Joi.number().integer().positive().allow(null),
    status: Joi.string().valid("pending", "in_progress", "done", "completed", "cancelled").allow(null),
    priority: Joi.string().valid("low", "medium", "high", "urgent").allow(null),
  }),
};

export const createTaskSchema = {
  body: Joi.object({
    title: Joi.string().trim().min(1).max(255).required(),
    description: Joi.string().trim().allow(null, ""),
    assignedToId: Joi.number().integer().positive().required(),
    branchId: Joi.number().integer().positive().allow(null),
    priority: Joi.string().valid("low", "medium", "high", "urgent").default("medium"),
    dueAt: Joi.date().iso().allow(null),
    dueDate: Joi.date().iso().allow(null),
    locationAddress: Joi.string().trim().allow(null, ""),
    latitude: Joi.number().allow(null),
    longitude: Joi.number().allow(null),
  }),
};

export const updateTaskStatusSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    status: Joi.string().valid("pending", "in_progress", "done", "completed", "cancelled").required(),
    note: Joi.string().trim().allow(null, ""),
    attachmentUrl: Joi.string().trim().allow(null, ""),
  }),
};

export const reassignTaskSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    assignedToId: Joi.number().integer().positive().required(),
  }),
};

export const addTaskCommentSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    comment: Joi.string().trim().min(1).required(),
    attachment: Joi.string().trim().allow(null, ""),
  }),
};

export const updateTaskCommentSchema = {
  params: Joi.object({
    taskId: id,
    commentId: id,
  }),
  body: Joi.object({
    comment: Joi.string().trim().min(1),
    attachment: Joi.string().trim().allow(null, ""),
  }).min(1),
};

export const updateTaskSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    title: Joi.string().trim().min(1).max(255),
    description: Joi.string().trim().allow(null, ""),
    branchId: Joi.number().integer().positive().allow(null),
    priority: Joi.string().valid("low", "medium", "high", "urgent"),
    dueAt: Joi.date().iso().allow(null),
    dueDate: Joi.date().iso().allow(null),
    locationAddress: Joi.string().trim().allow(null, ""),
    latitude: Joi.number().allow(null),
    longitude: Joi.number().allow(null),
  }).min(1),
};
