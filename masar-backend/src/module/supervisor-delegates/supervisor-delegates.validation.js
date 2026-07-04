import Joi from "joi";

const id = Joi.number().integer().positive().required();

export const supervisorDelegateIdSchema = {
  params: Joi.object({ id }),
};

export const listSupervisorDelegatesQuerySchema = {
  query: Joi.object({
    page: Joi.number().integer().positive().allow(null),
    limit: Joi.number().integer().positive().max(100).allow(null),
    sort: Joi.string().trim().allow(null, ""),
    fields: Joi.string().trim().allow(null, ""),
    supervisorId: Joi.number().integer().positive().allow(null),
    delegateId: Joi.number().integer().positive().allow(null),
    isActive: Joi.boolean().allow(null),
  }),
};

export const createSupervisorDelegateSchema = {
  body: Joi.object({
    supervisorId: Joi.number().integer().positive().required(),
    delegateId: Joi.number().integer().positive().required(),
  }),
};

export const updateSupervisorDelegateSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    isActive: Joi.boolean().required(),
  }),
};

export const supervisorUserIdSchema = {
  params: Joi.object({ id }),
};
