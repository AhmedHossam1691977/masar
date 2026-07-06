import Joi from "joi";

const id = Joi.number().integer().positive().required();
const nullableString = Joi.string().trim().allow(null, "");

const baseUserBody = {
  name: Joi.string().trim().min(1).max(255),
  email: Joi.string().trim().email({ tlds: { allow: false } }).allow(null, ""),
  password: Joi.string().min(6).max(255),
  roleId: Joi.number().integer().positive().allow(null),
  branchId: Joi.number().integer().positive().allow(null),
  phone: nullableString.max(30),
  nationalId: nullableString.max(50),
  profileImage: nullableString.max(500),
  status: Joi.string().valid("active", "inactive", "suspended"),
  isActive: Joi.boolean(),
  isBlocked: Joi.boolean(),
  forceResetPassword: Joi.boolean(),
};

export const userIdSchema = {
  params: Joi.object({ id }),
};

export const listUsersQuerySchema = {
  query: Joi.object({
    page: Joi.number().integer().positive().allow(null),
    limit: Joi.number().integer().positive().max(100).allow(null),
    sort: Joi.string().trim().allow(null, ""),
    fields: Joi.string().trim().allow(null, ""),
    keyword: Joi.string().trim().allow(null, ""),
    includeDeleted: Joi.boolean().allow(null),
    roleId: Joi.number().integer().positive().allow(null),
    branchId: Joi.number().integer().positive().allow(null),
    status: Joi.string().valid("active", "inactive", "suspended").allow(null),
    isActive: Joi.boolean().allow(null),
  }),
};

export const createUserSchema = {
  body: Joi.object({
    ...baseUserBody,
    name: baseUserBody.name.required(),
    password: baseUserBody.password.required(),
  }),
};

export const updateUserSchema = {
  params: Joi.object({ id }),
  body: Joi.object(baseUserBody).min(1),
};
