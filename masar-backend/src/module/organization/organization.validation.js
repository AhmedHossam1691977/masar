import Joi from "joi";

export const organizationSchema = {
  body: Joi.object({
    name: Joi.string().trim().min(1).max(255).required(),
    taxNumber: Joi.string().trim().max(100).allow(null, ""),
    commercialRegister: Joi.string().trim().max(100).allow(null, ""),
    status: Joi.string().valid("active", "inactive").default("active"),
  }),
};

export const updateOrganizationSchema = {
  body: Joi.object({
    name: Joi.string().trim().min(1).max(255),
    taxNumber: Joi.string().trim().max(100).allow(null, ""),
    commercialRegister: Joi.string().trim().max(100).allow(null, ""),
    status: Joi.string().valid("active", "inactive"),
  }).min(1),
};
