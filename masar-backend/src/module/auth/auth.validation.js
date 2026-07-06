import Joi from "joi";
import { createUserSchema } from "../user/user.validation.js";

const identifier = Joi.alternatives()
  .try(
    Joi.string().trim().email({ tlds: { allow: false } }),
    Joi.string().trim().pattern(/^[0-9+\-\s()]{6,30}$/)
  )
  .required();

const registerBody = createUserSchema.body
  .fork(["roleId", "branchId", "profileImage", "status", "isActive", "isBlocked"], (schema) => schema.forbidden())
  .fork(["name", "password"], (schema) => schema.required());

export const registerSchema = {
  body: registerBody,
};

export const loginSchema = {
  body: Joi.object({
    identifier,
    password: Joi.string().min(6).max(255).required(),
  }),
};

export const logoutSchema = {
  body: Joi.object({}),
};

export const changePasswordSchema = {
  body: Joi.object({
    currentPassword: Joi.string().min(6).max(255).required(),
    newPassword: Joi.string().min(6).max(255).required(),
    confirmPassword: Joi.string().valid(Joi.ref("newPassword")).required().messages({
      "any.only": "Passwords do not match",
    }),
  }),
};

export const forgotPasswordSchema = {
  body: Joi.object({
    identifier,
  }),
};

export const verifyResetCodeSchema = {
  body: Joi.object({
    code: Joi.string().trim().required(),
  }),
};

export const resetPasswordSchema = {
  body: Joi.object({
    code: Joi.string().trim().required(),
    newPassword: Joi.string().min(6).max(255).required(),
    confirmPassword: Joi.string().valid(Joi.ref("newPassword")).required().messages({
      "any.only": "Passwords do not match",
    }),
  }),
};
