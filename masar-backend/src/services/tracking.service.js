import { Op } from "sequelize";
import { Branch, DelegateLocation, Role, SupervisorDelegate, User } from "../../database/models/index.js";

const delegateAttributes = ["id", "name", "email", "phone", "profileImage", "branchId"];
const trackingRoleSlugs = new Set(["rep", "delegate"]);
const trackingAdminRoleSlugs = new Set(["super_admin", "admin"]);

const getRoleSlug = (user) => String(user?.roleDetails?.slug || user?.roleDetails?.name || "").toLowerCase();

const toNullableNumber = (value) => (value === null || value === undefined ? null : Number(value));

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

export const getDelegateLocationHistory = (delegateId, filters = {}) => {
  const limit = Math.min(Number(filters.limit) || 100, 1000);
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
    order: [["recordedAt", "DESC"]],
    include: [{ model: User, as: "delegate", required: false, attributes: delegateAttributes }],
  });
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
