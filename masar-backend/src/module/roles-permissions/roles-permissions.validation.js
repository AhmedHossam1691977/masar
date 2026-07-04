import Joi from "joi";

const id = Joi.number().integer().positive().required();
const roleName = Joi.string().trim().min(1).max(100);
const roleSlug = Joi.string()
  .trim()
  .lowercase()
  .pattern(/^[a-z0-9]+(?:[_-][a-z0-9]+)*$/)
  .max(50);
const roleDescription = Joi.string().trim().allow(null, "");

export const roleIdSchema = {
  params: Joi.object({ id }),
};

export const listRolesQuerySchema = {
  query: Joi.object({
    page: Joi.number().integer().positive().allow(null),
    limit: Joi.number().integer().positive().max(100).allow(null),
    sort: Joi.string().trim().allow(null, ""),
    fields: Joi.string().trim().allow(null, ""),
    keyword: Joi.string().trim().allow(null, ""),
    isActive: Joi.boolean().allow(null),
    isSystem: Joi.boolean().allow(null),
  }),
};

export const listPermissionsQuerySchema = {
  query: Joi.object({
    page: Joi.number().integer().positive().allow(null),
    limit: Joi.number().integer().positive().max(100).allow(null),
    sort: Joi.string().trim().allow(null, ""),
    fields: Joi.string().trim().allow(null, ""),
    keyword: Joi.string().trim().allow(null, ""),
    module: Joi.string().trim().allow(null, ""),
    isActive: Joi.boolean().allow(null),
  }),
};

export const createRoleSchema = {
  body: Joi.object({
    name: roleName.required(),
    slug: roleSlug.required(),
    description: roleDescription,
  }),
};

export const updateRoleSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    name: roleName,
    description: roleDescription,
    isActive: Joi.boolean(),
  }).min(1),
};

export const updateRolePermissionsSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    permissionIds: Joi.array().items(Joi.number().integer().positive()).required(),
  }),
};
