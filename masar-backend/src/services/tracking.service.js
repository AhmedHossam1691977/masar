import { Op } from "sequelize";
import { Branch, DelegateLocation, Role, SupervisorDelegate, User } from "../../database/models/index.js";

const delegateAttributes = ["id", "name", "email", "phone", "profileImage", "branchId"];
const trackingRoleSlugs = new Set(["representative"]);
const trackingAdminRoleSlugs = new Set(["superadmin", "admin"]);
const onlineWindowMs = 2 * 60 * 1000;
const maxHistoryLimit = 20000;

const getRoleSlug = (user) => String(user?.roleDetails?.slug || user?.roleDetails?.name || "").toLowerCase();

const toNullableNumber = (value) => (value === null || value === undefined ? null : Number(value));

export const isDelegateLocationOnline = (location, now = new Date()) => {
  const recordedAt = location?.recordedAt ? new Date(location.recordedAt) : null;

  return Boolean(recordedAt && now.getTime() - recordedAt.getTime() <= onlineWindowMs);
};

const serializeLocation = (location) => {
  const rawLocation = location?.toJSON ? location.toJSON() : location;

  return {
    id: rawLocation.id,
    delegateId: rawLocation.delegateId,
    latitude: Number(rawLocation.latitude),
    longitude: Number(rawLocation.longitude),
    accuracy: toNullableNumber(rawLocation.accuracy),
    speed: toNullableNumber(rawLocation.speed),
    batteryLevel: rawLocation.batteryLevel ?? null,
    recordedAt: rawLocation.recordedAt,
    isOnline: isDelegateLocationOnline(rawLocation),
    createdAt: rawLocation.createdAt,
    updatedAt: rawLocation.updatedAt,
  };
};

const serializeDelegate = (delegate) => {
  if (!delegate) {
    return null;
  }

  const rawDelegate = delegate.toJSON ? delegate.toJSON() : delegate;

  return {
    id: rawDelegate.id,
    name: rawDelegate.name,
    email: rawDelegate.email,
    phone: rawDelegate.phone,
    profileImage: rawDelegate.profileImage,
    branchId: rawDelegate.branchId,
  };
};

export const getDelegateForTracking = (delegateId, options = {}) =>
  User.findByPk(delegateId, {
    attributes: delegateAttributes,
    include: [
      { model: Role, as: "roleDetails", required: false },
      { model: Branch, as: "directBranch", required: false },
    ],
    transaction: options.transaction,
  });

export const isTrackableDelegate = (delegate) => trackingRoleSlugs.has(getRoleSlug(delegate));

export const saveDelegateLocation = async (delegateId, payload, options = {}) => {
  const location = await DelegateLocation.create(
    {
      delegateId,
      latitude: payload.latitude,
      longitude: payload.longitude,
      accuracy: payload.accuracy ?? null,
      speed: payload.speed ?? null,
      batteryLevel: payload.batteryLevel ?? null,
      recordedAt: payload.recordedAt ?? new Date(),
    },
    { transaction: options.transaction }
  );

  return location;
};

export const getLatestDelegateLocation = (delegateId) =>
  DelegateLocation.findOne({
    where: { delegateId },
    order: [["recordedAt", "DESC"]],
    include: [{ model: User, as: "delegate", required: false, attributes: delegateAttributes }],
  });

const getHistoryLimit = (filters = {}) => {
  if (filters.limit) {
    return Math.min(Number(filters.limit) || 100, maxHistoryLimit);
  }

  return filters.from || filters.to ? maxHistoryLimit : 100;
};

const coordinateDistanceMeters = (first, second) => {
  const latScale = 111320;
  const averageLat = ((Number(first.latitude) + Number(second.latitude)) / 2) * (Math.PI / 180);
  const lngScale = Math.cos(averageLat) * latScale;
  const latDelta = (Number(first.latitude) - Number(second.latitude)) * latScale;
  const lngDelta = (Number(first.longitude) - Number(second.longitude)) * lngScale;

  return Math.sqrt(latDelta * latDelta + lngDelta * lngDelta);
};

const pointToSegmentDistanceMeters = (point, start, end) => {
  const latScale = 111320;
  const averageLat = ((Number(start.latitude) + Number(end.latitude)) / 2) * (Math.PI / 180);
  const lngScale = Math.cos(averageLat) * latScale;
  const pointX = Number(point.longitude) * lngScale;
  const pointY = Number(point.latitude) * latScale;
  const startX = Number(start.longitude) * lngScale;
  const startY = Number(start.latitude) * latScale;
  const endX = Number(end.longitude) * lngScale;
  const endY = Number(end.latitude) * latScale;
  const segmentLengthSquared = (endX - startX) ** 2 + (endY - startY) ** 2;

  if (segmentLengthSquared === 0) {
    return coordinateDistanceMeters(point, start);
  }

  const ratio = Math.max(0, Math.min(1, ((pointX - startX) * (endX - startX) + (pointY - startY) * (endY - startY)) / segmentLengthSquared));
  const projectedX = startX + ratio * (endX - startX);
  const projectedY = startY + ratio * (endY - startY);

  return Math.sqrt((pointX - projectedX) ** 2 + (pointY - projectedY) ** 2);
};

const simplifyLocations = (locations, toleranceMeters) => {
  if (!toleranceMeters || locations.length <= 2) {
    return locations;
  }

  let farthestIndex = 0;
  let farthestDistance = 0;
  const first = locations[0];
  const last = locations.at(-1);

  for (let index = 1; index < locations.length - 1; index += 1) {
    const distance = pointToSegmentDistanceMeters(locations[index], first, last);

    if (distance > farthestDistance) {
      farthestDistance = distance;
      farthestIndex = index;
    }
  }

  if (farthestDistance <= toleranceMeters) {
    return [first, last];
  }

  const left = simplifyLocations(locations.slice(0, farthestIndex + 1), toleranceMeters);
  const right = simplifyLocations(locations.slice(farthestIndex), toleranceMeters);

  return [...left.slice(0, -1), ...right];
};

export const getDelegateLocationHistory = (delegateId, filters = {}) => {
  const limit = getHistoryLimit(filters);
  const orderDirection = String(filters.order || filters.sort || "").toLowerCase() === "asc" ? "ASC" : "DESC";
  const where = { delegateId };

  if (filters.from || filters.to) {
    where.recordedAt = {};

    if (filters.from) {
      where.recordedAt[Op.gte] = filters.from;
    }

    if (filters.to) {
      where.recordedAt[Op.lte] = filters.to;
    }
  }

  return DelegateLocation.findAll({
    where,
    limit,
    order: [["recordedAt", orderDirection]],
    include: [{ model: User, as: "delegate", required: false, attributes: delegateAttributes }],
  }).then((locations) => simplifyLocations(locations, Number(filters.simplifyTolerance) || 0));
};

export const getTrackingScopeForUser = async (userId) => {
  const user = await User.findByPk(userId, {
    attributes: [...delegateAttributes, "roleId"],
    include: [
      { model: Role, as: "roleDetails", required: false },
      { model: Branch, as: "directBranch", required: false },
      { model: Branch, as: "supervisedBranches", required: false, through: { attributes: [] } },
      { model: Branch, as: "primarySupervisedBranches", required: false },
    ],
  });

  const roleSlug = getRoleSlug(user);
  const branchIds = new Set();

  if (user?.branchId) {
    branchIds.add(Number(user.branchId));
  }

  for (const branch of user?.supervisedBranches || []) {
    branchIds.add(Number(branch.id));
  }

  for (const branch of user?.primarySupervisedBranches || []) {
    branchIds.add(Number(branch.id));
  }

  return {
    user,
    roleSlug,
    isAdmin: trackingAdminRoleSlugs.has(roleSlug),
    isSupervisor: roleSlug === "supervisor",
    isSelfTrackingUser: trackingRoleSlugs.has(roleSlug),
    branchIds: [...branchIds],
  };
};

export const getVisibleDelegateIdsForUser = async (userId) => {
  const scope = await getTrackingScopeForUser(userId);

  if (!scope.user) {
    return { scope, delegateIds: [] };
  }

  if (scope.isAdmin) {
    const delegates = await User.findAll({
      attributes: ["id"],
      include: [{ model: Role, as: "roleDetails", required: true, where: { slug: { [Op.in]: [...trackingRoleSlugs] } } }],
      where: { isDeleted: false },
    });

    return { scope, delegateIds: delegates.map((delegate) => delegate.id) };
  }

  if (scope.isSupervisor) {
    const delegateIds = new Set();

    if (scope.branchIds.length > 0) {
      const branchDelegates = await User.findAll({
        attributes: ["id"],
        include: [{ model: Role, as: "roleDetails", required: true, where: { slug: { [Op.in]: [...trackingRoleSlugs] } } }],
        where: {
          branchId: { [Op.in]: scope.branchIds },
          isDeleted: false,
        },
      });

      branchDelegates.forEach((delegate) => delegateIds.add(delegate.id));
    }

    const assignedDelegates = await SupervisorDelegate.findAll({
      attributes: ["delegateId"],
      where: {
        supervisorId: scope.user.id,
        isActive: true,
      },
    });

    assignedDelegates.forEach((mapping) => delegateIds.add(mapping.delegateId));

    return { scope, delegateIds: [...delegateIds] };
  }

  if (scope.isSelfTrackingUser) {
    return { scope, delegateIds: [scope.user.id] };
  }

  return { scope, delegateIds: [] };
};

export const canUserViewDelegateLocation = async (userId, delegateId) => {
  const { delegateIds } = await getVisibleDelegateIdsForUser(userId);
  return delegateIds.some((visibleDelegateId) => String(visibleDelegateId) === String(delegateId));
};

const getSupervisorUserRoomsForDelegate = async (delegate) => {
  const supervisorIds = new Set();

  if (delegate?.branchId) {
    const branch = await Branch.findByPk(delegate.branchId, {
      include: [
        { model: User, as: "supervisors", required: false, attributes: ["id"], through: { attributes: [] } },
        { model: User, as: "primarySupervisor", required: false, attributes: ["id"] },
      ],
    });

    for (const supervisor of branch?.supervisors || []) {
      supervisorIds.add(supervisor.id);
    }

    if (branch?.primarySupervisor?.id) {
      supervisorIds.add(branch.primarySupervisor.id);
    }
  }

  const mappings = await SupervisorDelegate.findAll({
    attributes: ["supervisorId"],
    where: {
      delegateId: delegate.id,
      isActive: true,
    },
  });

  mappings.forEach((mapping) => supervisorIds.add(mapping.supervisorId));

  return [...supervisorIds].map((supervisorId) => `user:${supervisorId}`);
};

export const getTrackingRoomsForUser = async (userId) => {
  const scope = await getTrackingScopeForUser(userId);
  const rooms = new Set();

  if (scope.isAdmin) {
    rooms.add("tracking:all");
  }

  if (scope.isSupervisor) {
    scope.branchIds.forEach((branchId) => rooms.add(`branch:${branchId}:tracking`));
  }

  return [...rooms];
};

export const buildDelegateLocationPayload = (location, delegate = null) => ({
  ...serializeLocation(location),
  delegate: serializeDelegate(delegate || location?.delegate),
});

export const emitDelegateLocation = async (io, location, delegate = null) => {
  if (!io) {
    return null;
  }

  const resolvedDelegate = delegate || (await getDelegateForTracking(location.delegateId));
  const payload = buildDelegateLocationPayload(location, resolvedDelegate);
  const rooms = new Set(["tracking:all", `user:${location.delegateId}`]);

  if (resolvedDelegate?.branchId) {
    rooms.add(`branch:${resolvedDelegate.branchId}:tracking`);
  }

  const supervisorRooms = await getSupervisorUserRoomsForDelegate(resolvedDelegate);
  supervisorRooms.forEach((room) => rooms.add(room));

  rooms.forEach((room) => {
    io.to(room).emit("delegate_location_updated", payload);
  });

  return payload;
};
