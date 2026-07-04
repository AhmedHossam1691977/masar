import Joi from "joi";

const id = Joi.number().integer().positive().required();
const nullableString = Joi.string().trim().allow(null, "");

export const chatIdSchema = {
  params: Joi.object({ id }),
};

export const getOrCreateChatSchema = {
  body: Joi.object({
    supervisorId: Joi.number().integer().positive().required(),
    delegateId: Joi.number().integer().positive().required(),
  }),
};

export const sendChatMessageSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    message: Joi.string().trim().min(1).required(),
    attachmentUrl: nullableString.max(500),
  }),
};

export const markChatMessagesReadSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    messageIds: Joi.array().items(Joi.number().integer().positive()).min(1).allow(null),
  }),
};

export const sendDirectMessageSchema = {
  body: Joi.object({
    branchId: Joi.number().integer().positive().allow(null),
    receiverId: Joi.number().integer().positive().required(),
    body: Joi.string().trim().allow(null, ""),
    attachment: nullableString.max(500),
  }).or("body", "attachment"),
};

export const directMessageThreadSchema = {
  query: Joi.object({
    senderId: Joi.number().integer().positive().required(),
    receiverId: Joi.number().integer().positive().required(),
    branchId: Joi.number().integer().positive().allow(null),
    page: Joi.number().integer().positive().allow(null),
    limit: Joi.number().integer().positive().allow(null),
  }),
};

export const directMessageIdSchema = {
  params: Joi.object({ id }),
};
