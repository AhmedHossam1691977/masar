import Joi from "joi";

const id = Joi.number().integer().positive().required();
const nullableString = Joi.string().trim().allow(null, "");

export const assetIdSchema = {
  params: Joi.object({ id }),
};

export const listAssetsQuerySchema = {
  query: Joi.object({
    page: Joi.number().integer().positive().allow(null),
    limit: Joi.number().integer().positive().max(100).allow(null),
    sort: Joi.string().trim().allow(null, ""),
    fields: Joi.string().trim().allow(null, ""),
    keyword: Joi.string().trim().allow(null, ""),
    branchId: Joi.number().integer().positive().allow(null),
    type: Joi.string().trim().allow(null, ""),
    status: Joi.string().valid("available", "assigned", "in_use", "returned", "maintenance", "lost", "damaged").allow(null),
  }),
};

export const assetAssignmentsQuerySchema = {
  query: Joi.object({
    page: Joi.number().integer().positive().allow(null),
    limit: Joi.number().integer().positive().max(100).allow(null),
    sort: Joi.string().trim().allow(null, ""),
    fields: Joi.string().trim().allow(null, ""),
    keyword: Joi.string().trim().allow(null, ""),
    returnedAt: Joi.boolean().allow(null),
    userId: Joi.number().integer().positive().allow(null),
  }),
};

export const createAssetSchema = {
  body: Joi.object({
    name: Joi.string().trim().min(1).max(255).required(),
    type: Joi.string().trim().min(1).max(255).default("other"),
    serialNumber: nullableString.max(255),
    branchId: Joi.number().integer().positive().allow(null),
    value: Joi.number().min(0).allow(null),
    status: Joi.string().valid("available", "assigned", "in_use", "returned", "maintenance", "lost", "damaged"),
    notes: Joi.string().trim().allow(null, ""),
  }),
};

export const updateAssetSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    name: Joi.string().trim().min(1).max(255),
    type: Joi.string().trim().min(1).max(255),
    serialNumber: nullableString.max(255),
    branchId: Joi.number().integer().positive().allow(null),
    value: Joi.number().min(0).allow(null),
    status: Joi.string().valid("available", "assigned", "in_use", "returned", "maintenance", "lost", "damaged"),
    notes: Joi.string().trim().allow(null, ""),
  }).min(1),
};

export const assignAssetSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    userId: Joi.number().integer().positive().required(),
    handoverNotes: Joi.string().trim().allow(null, ""),
  }),
};

export const returnAssetSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    returnNotes: Joi.string().trim().allow(null, ""),
  }),
};
