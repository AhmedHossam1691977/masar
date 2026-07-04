import Joi from "joi";

const id = Joi.number().integer().positive().required();
const nullableString = Joi.string().trim().allow(null, "");

export const fuelLogIdSchema = {
  params: Joi.object({ id }),
};

export const listFuelLogsQuerySchema = {
  query: Joi.object({
    page: Joi.number().integer().positive().allow(null),
    limit: Joi.number().integer().positive().max(100).allow(null),
    sort: Joi.string().trim().allow(null, ""),
    fields: Joi.string().trim().allow(null, ""),
    keyword: Joi.string().trim().allow(null, ""),
    vehicleId: Joi.number().integer().positive().allow(null),
    userId: Joi.number().integer().positive().allow(null),
    delegateId: Joi.number().integer().positive().allow(null),
    approvalStatus: Joi.string().valid("pending", "approved", "rejected").allow(null),
    dateFrom: Joi.date().iso().allow(null),
    dateTo: Joi.date().iso().allow(null),
  }),
};

export const createFuelLogSchema = {
  body: Joi.object({
    vehicleId: Joi.number().integer().positive().required(),
    delegateId: Joi.number().integer().positive().allow(null),
    liters: Joi.number().positive().required(),
    pricePerLiter: Joi.number().positive().required(),
    totalCost: Joi.number().positive().required(),
    stationName: nullableString.max(255),
    odometer: Joi.number().allow(null),
    odometerReading: Joi.number().integer().positive().allow(null),
    fueledAt: Joi.date().iso().allow(null),
    recordedAt: Joi.date().iso().allow(null),
  }),
};

export const approveFuelLogSchema = {
  params: Joi.object({ id }),
  body: Joi.object({}),
};

export const rejectFuelLogSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    rejectionReason: Joi.string().trim().max(2000).allow(null, ""),
  }),
};

export const updateFuelLogSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    vehicleId: Joi.number().integer().positive(),
    delegateId: Joi.number().integer().positive().allow(null),
    liters: Joi.number().positive(),
    pricePerLiter: Joi.number().positive(),
    totalCost: Joi.number().positive(),
    stationName: nullableString.max(255),
    odometer: Joi.number().allow(null),
    odometerReading: Joi.number().integer().positive().allow(null),
    fueledAt: Joi.date().iso().allow(null),
    recordedAt: Joi.date().iso().allow(null),
  }).min(1),
};
