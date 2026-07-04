import { Op } from "sequelize";
import { sequelize } from "../../../database/config/database.js";
import { Branch, RepLocation, Role, Route, RoutePoint, Task, User, Vehicle } from "../../../database/models/index.js";
import { logActivity } from "../../services/audit.service.js";
import {
  buildDelegateLocationPayload,
  canUserViewDelegateLocation,
  emitDelegateLocation,
  getDelegateForTracking,
  getDelegateLocationHistory,
  getLatestDelegateLocation,
  getVisibleDelegateIdsForUser,
  isTrackableDelegate,
  saveDelegateLocation,
} from "../../services/tracking.service.js";
import { AppError } from "../../utils/appError.js";
import { ApiFeatures } from "../../utils/apiFeatures.js";

const routeInclude = [
  { model: User, as: "delegate", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
  { model: User, as: "user", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
  { model: Vehicle, as: "vehicle", required: false },
  { model: Task, as: "task", required: false },
];

const routeDetailsInclude = [
  ...routeInclude,
  {
    model: RoutePoint,
    as: "points",
    required: false,
    separate: true,
    order: [["sequence", "ASC"]],
  },
];

const requireAuthenticatedUserId = (req) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError("Authenticated user is required for tracking endpoints", 401);
  }

  return userId;
};

const toRadians = (value) => (Number(value) * Math.PI) / 180;

const haversineDistanceKm = (fromLat, fromLng, toLat, toLng) => {
  const earthRadiusKm = 6371;
  const latDelta = toRadians(toLat - fromLat);
  const lngDelta = toRadians(toLng - fromLng);

  const a =
    Math.sin(latDelta / 2) * Math.sin(latDelta / 2) +
    Math.cos(toRadians(fromLat)) * Math.cos(toRadians(toLat)) * Math.sin(lngDelta / 2) * Math.sin(lngDelta / 2);

  return 2 * earthRadiusKm * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const calculateRouteDistanceKm = (points = []) => {
  if (points.length < 2) {
    return null;
  }

  let totalDistance = 0;

  for (let index = 1; index < points.length; index += 1) {
    const previousPoint = points[index - 1];
    const currentPoint = points[index];

    totalDistance += haversineDistanceKm(
      Number(previousPoint.latitude),
      Number(previousPoint.longitude),
      Number(currentPoint.latitude),
      Number(currentPoint.longitude)
    );
  }

  return Number(totalDistance.toFixed(2));
};

export const submitLocationPing = async (req, res, next) => {
  try {
    const userId = requireAuthenticatedUserId(req);
    const delegate = await getDelegateForTracking(userId);

    if (!delegate || !isTrackableDelegate(delegate)) {
      return next(new AppError("Only reps and delegates can submit tracking locations", 403));
    }

    const location = await saveDelegateLocation(userId, req.body);
    const emittedPayload = await emitDelegateLocation(req.app.get("io"), location, delegate);

    await logActivity(
      req,
      {
        action: "location_ping",
        module: "tracking",
        targetType: "delegate_location",
        targetId: location.id,
        newValue: {
          locationId: location.id,
          delegateId: userId,
          recordedAt: location.recordedAt,
        },
      },
      { audit: false }
    );

    return res.status(201).json({
      meta: { status: 201, success: true },
      message: "Location ping submitted successfully",
      data: { location: emittedPayload || buildDelegateLocationPayload(location, delegate) },
    });
  } catch (error) {
    return next(error);
  }
};

const ensureDelegateVisibleForRequest = async (req, delegateId) => {
  const delegate = await getDelegateForTracking(delegateId);

  if (!delegate || !isTrackableDelegate(delegate)) {
    throw new AppError("Delegate not found", 404);
  }

  if (!(await canUserViewDelegateLocation(req.user.id, delegateId))) {
    throw new AppError("You are not allowed to view this delegate's location", 403);
  }

  return delegate;
};

export const latestDelegateLocation = async (req, res, next) => {
  try {
    const delegate = await ensureDelegateVisibleForRequest(req, req.params.delegateId);
    const location = await getLatestDelegateLocation(delegate.id);

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: {
        delegate,
        location: location ? buildDelegateLocationPayload(location, delegate) : null,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const delegateLocationHistory = async (req, res, next) => {
  try {
    const delegate = await ensureDelegateVisibleForRequest(req, req.params.delegateId);
    const locations = await getDelegateLocationHistory(delegate.id, req.query);

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: {
        delegate,
        length: locations.length,
        locations: locations.map((location) => buildDelegateLocationPayload(location, delegate)),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const latestVisibleDelegateLocations = async (req, res, next) => {
  try {
    const { delegateIds } = await getVisibleDelegateIdsForUser(req.user.id);

    if (!delegateIds.length) {
      return res.status(200).json({
        meta: { status: 200, success: true },
        data: {
          length: 0,
          locations: [],
        },
      });
    }

    const delegates = await User.findAll({
      where: { id: delegateIds },
      attributes: ["id", "name", "email", "phone", "profileImage", "branchId"],
      include: [
        { model: Role, as: "roleDetails", required: false },
        { model: Branch, as: "directBranch", required: false },
      ],
      order: [["id", "ASC"]],
    });

    const locations = await Promise.all(
      delegates.map(async (delegate) => {
        const location = await getLatestDelegateLocation(delegate.id);

        return {
          delegate,
          location: location ? buildDelegateLocationPayload(location, delegate) : null,
        };
      })
    );

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: {
        length: locations.length,
        locations,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const latestLocations = async (req, res, next) => {
  try {
    const userFilter = {};

    if (req.query.userId) {
      userFilter.id = req.query.userId;
    }

    if (req.query.branchId) {
      userFilter.branchId = req.query.branchId;
    }

    const users = await User.findAll({
      where: userFilter,
      attributes: ["id", "name", "email", "phone", "profileImage", "branchId"],
      include: [{ model: Branch, as: "directBranch", required: false }],
      order: [["id", "ASC"]],
    });

    const latestLocationsByUser = await Promise.all(
      users.map(async (user) => {
        const latestLocation = await RepLocation.findOne({
          where: { userId: user.id },
          order: [["recordedAt", "DESC"]],
        });

        return {
          user,
          latestLocation,
        };
      })
    );

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: {
        length: latestLocationsByUser.length,
        locations: latestLocationsByUser,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const startRoute = async (req, res, next) => {
  try {
    const userId = requireAuthenticatedUserId(req);

    const openRoute = await Route.findOne({
      where: {
        delegateId: userId,
        endedAt: null,
        status: { [Op.in]: ["active", "in_progress"] },
      },
      order: [["startedAt", "DESC"]],
    });

    if (openRoute) {
      return next(new AppError("There is already an open route for this user", 400));
    }

    const route = await Route.create({
      delegateId: userId,
      userId,
      vehicleId: req.body.vehicleId ?? null,
      taskId: req.body.taskId ?? null,
      startedAt: req.body.startTime || new Date(),
      startTime: req.body.startTime ?? null,
      startLat: req.body.startLat ?? null,
      startLng: req.body.startLng ?? null,
      status: "in_progress",
    });

    const createdRoute = await Route.findByPk(route.id, {
      include: routeDetailsInclude,
    });
    await logActivity(req, {
      action: "route_started",
      module: "tracking",
      targetType: "route",
      targetId: route.id,
      newValue: createdRoute,
    });

    return res.status(201).json({
      meta: { status: 201, success: true },
      message: "Route started successfully",
      data: { route: createdRoute },
    });
  } catch (error) {
    return next(error);
  }
};

export const appendRoutePoints = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const userId = requireAuthenticatedUserId(req);

    const route = await Route.findByPk(req.params.id, { transaction });

    if (!route) {
      await transaction.rollback();
      return next(new AppError("Route not found", 404));
    }

    if (route.delegateId !== userId) {
      await transaction.rollback();
      return next(new AppError("You are not allowed to update this route", 403));
    }

    if (route.endedAt || route.status === "completed" || route.status === "cancelled") {
      await transaction.rollback();
      return next(new AppError("This route is already closed", 400));
    }

    const oldValue = route.toJSON();
    const existingPointsCount = await RoutePoint.count({
      where: { routeId: route.id },
      transaction,
    });

    const pointsPayload = req.body.points.map((point, index) => ({
      routeId: route.id,
      latitude: point.latitude,
      longitude: point.longitude,
      accuracy: point.accuracy ?? null,
      speed: point.speed ?? null,
      batteryLevel: point.batteryLevel ?? null,
      sequence: existingPointsCount + index + 1,
      sequenceNo: existingPointsCount + index + 1,
      recordedAt: point.recordedAt ?? new Date(),
    }));

    await RoutePoint.bulkCreate(pointsPayload, { transaction });

    await route.update(
      {
        status: "in_progress",
      },
      { transaction }
    );

    await logActivity(
      req,
      {
        action: "route_points_appended",
        module: "tracking",
        targetType: "route",
        targetId: route.id,
        oldValue,
        newValue: {
          route,
          pointsAdded: pointsPayload.length,
          totalPoints: existingPointsCount + pointsPayload.length,
        },
      },
      { transaction }
    );

    await transaction.commit();

    const updatedRoute = await Route.findByPk(route.id, {
      include: routeDetailsInclude,
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Route points appended successfully",
      data: { route: updatedRoute },
    });
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
};

export const endRoute = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const userId = requireAuthenticatedUserId(req);

    const route = await Route.findByPk(req.params.id, {
      include: [{ model: RoutePoint, as: "points", required: false }],
      transaction,
    });

    if (!route) {
      await transaction.rollback();
      return next(new AppError("Route not found", 404));
    }

    if (route.delegateId !== userId) {
      await transaction.rollback();
      return next(new AppError("You are not allowed to end this route", 403));
    }

    if (route.endedAt || route.status === "completed" || route.status === "cancelled") {
      await transaction.rollback();
      return next(new AppError("This route is already closed", 400));
    }

    const oldValue = route.toJSON();
    const orderedPoints = [...(route.points || [])].sort((firstPoint, secondPoint) => firstPoint.sequence - secondPoint.sequence);
    const totalDistanceKm = calculateRouteDistanceKm(orderedPoints);

    await route.update(
      {
        endedAt: req.body.endTime || new Date(),
        endTime: req.body.endTime ?? new Date(),
        endLat: req.body.endLat ?? orderedPoints.at(-1)?.latitude ?? null,
        endLng: req.body.endLng ?? orderedPoints.at(-1)?.longitude ?? null,
        totalDistanceKm,
        distanceKm: totalDistanceKm,
        status: "completed",
      },
      { transaction }
    );

    await logActivity(
      req,
      {
        action: "route_ended",
        module: "tracking",
        targetType: "route",
        targetId: route.id,
        oldValue,
        newValue: route,
      },
      { transaction }
    );

    await transaction.commit();

    const endedRoute = await Route.findByPk(route.id, {
      include: routeDetailsInclude,
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: totalDistanceKm === null ? "Route ended successfully. Total distance was left null because there were not enough points." : "Route ended successfully",
      data: { route: endedRoute },
    });
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
};

export const routeHistory = async (req, res, next) => {
  try {
    const requestedUserId = req.query.userId || req.user?.id;

    if (!requestedUserId) {
      return next(new AppError("A user id is required to load route history", 400));
    }

    const apiFeatures = new ApiFeatures(req.query, Route).fields().filter().sort().pagination();

    apiFeatures.queryOptions.where = {
      ...apiFeatures.queryOptions.where,
      [Op.or]: [{ delegateId: requestedUserId }, { userId: requestedUserId }],
    };

    if (!apiFeatures.queryOptions.order.length) {
      apiFeatures.queryOptions.order = [["startedAt", "DESC"]];
    }

    const { count, rows: routes } = await Route.findAndCountAll({
      ...apiFeatures.getOptions(),
      include: routeDetailsInclude,
    });

    return res.status(200).json({
      meta: {
        status: 200,
        success: true,
        ...apiFeatures.getPaginationMeta(count),
      },
      data: {
        length: routes.length,
        routes,
      },
    });
  } catch (error) {
    return next(error);
  }
};
