import Joi from "joi";

const id = Joi.number().integer().positive().required();

export const notificationIdSchema = {
  params: Joi.object({ id }),
};

export const listNotificationsQuerySchema = {
  query: Joi.object({
    isRead: Joi.boolean().allow(null),
    page: Joi.number().integer().positive().allow(null),
    limit: Joi.number().integer().positive().allow(null),
  }),
};
