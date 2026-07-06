import Joi from "joi";

const id = Joi.number().integer().positive().required();
const nullableString = Joi.string().trim().allow(null, "");
const latitude = Joi.number().min(-90).max(90);
const longitude = Joi.number().min(-180).max(180);
const orderStatus = Joi.string().valid("pending", "accepted", "in_progress", "delivered", "cancelled");

export const orderIdSchema = {
  params: Joi.object({ id }),
};

export const listOrdersQuerySchema = {
  query: Joi.object({
    page: Joi.number().integer().positive().allow(null),
    limit: Joi.number().integer().positive().max(100).allow(null),
    sort: Joi.string().trim().allow(null, ""),
    fields: Joi.string().trim().allow(null, ""),
    keyword: Joi.string().trim().allow(null, ""),
    delegateId: Joi.alternatives().try(Joi.number().integer().positive(), Joi.string().valid("me")).allow(null),
    status: orderStatus.allow(null),
    dateFrom: Joi.date().iso().allow(null),
    dateTo: Joi.date().iso().allow(null),
  }),
};

export const updateOrderStatusSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    status: orderStatus.required(),
    note: nullableString.max(2000),
    timestamp: Joi.date().iso().allow(null),
  }),
};

const pointSchema = Joi.object({
  address: Joi.string().trim().min(1).max(500).required(),
  lat: latitude.required(),
  lng: longitude.required(),
});

export const keetaOrderWebhookSchema = {
  body: Joi.object({
    keetaOrderId: Joi.string().trim().min(1).max(255),
    orderId: Joi.string().trim().min(1).max(255),
    id: Joi.alternatives().try(Joi.string().trim().min(1).max(255), Joi.number().integer().positive()),
    delegateId: Joi.number().integer().positive().allow(null),
    delegatePhone: nullableString.max(30),
    status: orderStatus.default("pending"),
    pickup: pointSchema,
    dropoff: pointSchema,
    pickupAddress: Joi.string().trim().min(1).max(500),
    pickupLat: latitude,
    pickupLng: longitude,
    dropoffAddress: Joi.string().trim().min(1).max(500),
    dropoffLat: latitude,
    dropoffLng: longitude,
    assignedAt: Joi.date().iso().allow(null),
    customerName: nullableString.max(255),
    customerPhone: nullableString.max(30),
    notes: nullableString.max(2000),
  })
    .or("keetaOrderId", "orderId", "id")
    .or("pickup", "pickupAddress")
    .or("dropoff", "dropoffAddress"),
};
