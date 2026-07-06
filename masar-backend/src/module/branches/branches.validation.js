import Joi from "joi";

const id = Joi.number().integer().positive().required();
const nullableString = Joi.string().trim().allow(null, "");

export const branchIdSchema = {
  params: Joi.object({ id }),
};

export const branchSupervisorParamsSchema = {
  params: Joi.object({
    id,
    userId: Joi.number().integer().positive().required(),
  }),
};

export const branchMemberParamsSchema = {
  params: Joi.object({
    id,
    userId: Joi.number().integer().positive().required(),
  }),
};

export const createBranchSchema = {
  body: Joi.object({
    name: Joi.string().trim().min(1).max(255).required(),
    code: nullableString.max(255),
    address: nullableString.max(255),
    phone: nullableString.max(50),
    email: Joi.string().trim().email({ tlds: { allow: false } }).allow(null, ""),
    managerName: nullableString.max(255),
    notes: Joi.string().trim().allow(null, ""),
    latitude: Joi.number().allow(null),
    longitude: Joi.number().allow(null),
    organizationId: Joi.number().integer().positive().allow(null),
    status: Joi.string().valid("active", "inactive"),
    isActive: Joi.boolean(),
  }),
};

export const updateBranchSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    name: Joi.string().trim().min(1).max(255),
    code: nullableString.max(255),
    address: nullableString.max(255),
    phone: nullableString.max(50),
    email: Joi.string().trim().email({ tlds: { allow: false } }).allow(null, ""),
    managerName: nullableString.max(255),
    notes: Joi.string().trim().allow(null, ""),
    latitude: Joi.number().allow(null),
    longitude: Joi.number().allow(null),
    organizationId: Joi.number().integer().positive().allow(null),
    status: Joi.string().valid("active", "inactive"),
    isActive: Joi.boolean(),
  }).min(1),
};

export const assignBranchSupervisorSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    userId: Joi.number().integer().positive().required(),
  }),
};

export const assignBranchMemberSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    userId: Joi.number().integer().positive().required(),
  }),
};
