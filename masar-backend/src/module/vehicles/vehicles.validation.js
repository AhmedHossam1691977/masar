import Joi from "joi";

const id = Joi.number().integer().positive().required();
const nullableString = Joi.string().trim().allow(null, "");

export const vehicleIdSchema = {
  params: Joi.object({ id }),
};

export const listVehiclesQuerySchema = {
  query: Joi.object({
    page: Joi.number().integer().positive().allow(null),
    limit: Joi.number().integer().positive().max(100).allow(null),
    sort: Joi.string().trim().allow(null, ""),
    fields: Joi.string().trim().allow(null, ""),
    keyword: Joi.string().trim().allow(null, ""),
    branchId: Joi.number().integer().positive().allow(null),
    status: Joi.string().valid("available", "assigned", "in_use", "maintenance", "inactive", "out_of_service").allow(null),
    year: Joi.number().integer().min(1900).max(2100).allow(null),
  }),
};

export const vehicleHistoryQuerySchema = {
  query: Joi.object({
    page: Joi.number().integer().positive().allow(null),
    limit: Joi.number().integer().positive().max(100).allow(null),
    sort: Joi.string().trim().allow(null, ""),
    fields: Joi.string().trim().allow(null, ""),
    keyword: Joi.string().trim().allow(null, ""),
    status: Joi.string().valid("available", "in_use", "maintenance", "out_of_service").allow(null),
    condition: Joi.string().valid("good", "needs_maintenance", "damaged").allow(null),
    returnedAt: Joi.boolean().allow(null),
  }),
};

export const createVehicleSchema = {
  body: Joi.object({
    plateNumber: Joi.string().trim().min(1).max(255).required(),
    brand: nullableString.max(255),
    model: nullableString.max(255),
    year: Joi.number().integer().min(1900).max(2100).allow(null),
    color: nullableString.max(100),
    branchId: Joi.number().integer().positive().allow(null),
    status: Joi.string().valid("available", "assigned", "in_use", "maintenance", "inactive", "out_of_service"),
    currentOdometer: Joi.number().allow(null),
    notes: Joi.string().trim().allow(null, ""),
  }),
};

export const updateVehicleSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    plateNumber: Joi.string().trim().min(1).max(255),
    brand: nullableString.max(255),
    model: nullableString.max(255),
    year: Joi.number().integer().min(1900).max(2100).allow(null),
    color: nullableString.max(100),
    branchId: Joi.number().integer().positive().allow(null),
    status: Joi.string().valid("available", "assigned", "in_use", "maintenance", "inactive", "out_of_service"),
    currentOdometer: Joi.number().allow(null),
    notes: Joi.string().trim().allow(null, ""),
  }).min(1),
};

export const createVehicleCheckSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    odometer: Joi.number().allow(null),
    fuelLevel: Joi.number().allow(null),
    condition: Joi.string().valid("good", "needs_maintenance", "damaged").default("good"),
    notes: Joi.string().trim().allow(null, ""),
    checkedAt: Joi.date().iso().allow(null),
  }),
};

export const createVehicleStatusLogSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    status: Joi.string().valid("available", "in_use", "maintenance", "out_of_service").required(),
    odometerReading: Joi.number().integer().positive().allow(null),
    notes: Joi.string().trim().allow(null, ""),
    recordedAt: Joi.date().iso().allow(null),
  }),
};

export const vehicleHandoverSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    vehicleId: Joi.number().integer().positive().required(),
    toUserId: Joi.number().integer().positive().required(),
    odometerReading: Joi.number().positive().required(),
    fuelLevel: Joi.number().min(0).required(),
    receiverNotes: Joi.string().trim().allow(null, ""),
    hasIssue: Joi.boolean().required(),
  }),
};

export const acceptHandoverSchema = {
  params: Joi.object({
    handoverId: Joi.number().integer().positive().required(),
  }),
  body: Joi.object({
    receiverNotes: Joi.string().trim().allow(null, ""),
  }),
};

export const rejectHandoverSchema = {
  params: Joi.object({
    handoverId: Joi.number().integer().positive().required(),
  }),
  body: Joi.object({
    receiverNotes: Joi.string().trim().allow(null, ""),
  }),
};
