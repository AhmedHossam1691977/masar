import Joi from "joi";

const id = Joi.number().integer().positive().required();
const latitude = Joi.number().min(-90).max(90);
const longitude = Joi.number().min(-180).max(180);

export const routeIdSchema = {
  params: Joi.object({ id }),
};

export const delegateIdSchema = {
  params: Joi.object({ delegateId: id }),
};

export const submitLocationSchema = {
  body: Joi.object({
    latitude: latitude.required(),
    longitude: longitude.required(),
    accuracy: Joi.number().allow(null),
    speed: Joi.number().allow(null),
    batteryLevel: Joi.number().integer().min(0).max(100).allow(null),
    recordedAt: Joi.date().iso().allow(null),
  }),
};

export const latestLocationQuerySchema = {
  query: Joi.object({
    userId: Joi.number().integer().positive().allow(null),
    branchId: Joi.number().integer().positive().allow(null),
    limit: Joi.number().integer().positive().allow(null),
    page: Joi.number().integer().positive().allow(null),
  }),
};

export const startRouteSchema = {
  body: Joi.object({
    vehicleId: Joi.number().integer().positive().allow(null),
    taskId: Joi.number().integer().positive().allow(null),
    startLat: latitude.allow(null),
    startLng: longitude.allow(null),
    startTime: Joi.date().iso().allow(null),
  }),
};

export const appendRoutePointsSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    points: Joi.array()
      .items(
        Joi.object({
          latitude: latitude.required(),
          longitude: longitude.required(),
          accuracy: Joi.number().allow(null),
          speed: Joi.number().allow(null),
          batteryLevel: Joi.number().integer().min(0).max(100).allow(null),
          recordedAt: Joi.date().iso().allow(null),
        })
      )
      .min(1)
      .required(),
  }),
};

export const endRouteSchema = {
  params: Joi.object({ id }),
  body: Joi.object({
    endLat: latitude.allow(null),
    endLng: longitude.allow(null),
    endTime: Joi.date().iso().allow(null),
  }),
};

export const routeHistoryQuerySchema = {
  query: Joi.object({
    userId: Joi.number().integer().positive().allow(null),
    limit: Joi.number().integer().positive().allow(null),
    page: Joi.number().integer().positive().allow(null),
  }),
};

export const delegateLocationHistoryQuerySchema = {
  params: Joi.object({ delegateId: id }),
  query: Joi.object({
    from: Joi.date().iso().allow(null),
    to: Joi.date().iso().allow(null),
    limit: Joi.number().integer().positive().max(20000).allow(null),
    order: Joi.string().valid("asc", "desc").allow(null),
    sort: Joi.string().valid("asc", "desc").allow(null),
    simplifyTolerance: Joi.number().min(0).allow(null),
  }),
};
