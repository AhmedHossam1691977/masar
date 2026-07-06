import { Op } from "sequelize";
import {
  Asset,
  Branch,
  DelegateLocation,
  FuelLog,
  Role,
  Task,
  User,
  Vehicle,
} from "../../../database/models/index.js";

const countByField = async (model, field, options = {}) => {
  const columnName = model.rawAttributes[field]?.field || field;
  const rows = await model.findAll({
    attributes: [field, [model.sequelize.fn("COUNT", model.sequelize.col(columnName)), "count"]],
    group: [field],
    raw: true,
    ...options,
  });

  return rows.reduce((summary, row) => {
    const key = row[field] ?? "unassigned";
    summary[key] = Number(row.count || 0);
    return summary;
  }, {});
};

const latestActivityLimit = 5;

export const dashboardSummary = async (req, res, next) => {
  try {
    const [
      totalUsers,
      usersByStatus,
      usersByRoleRows,
      totalBranches,
      branchesByStatus,
      totalTasks,
      tasksByStatus,
      tasksByPriority,
      totalVehicles,
      vehiclesByStatus,
      totalAssets,
      assetsByStatus,
      totalFuelLogs,
      fuelLogsByApprovalStatus,
      todayTrackingCount,
      latestTasks,
      latestFuelLogs,
    ] = await Promise.all([
      User.count({ where: { isDeleted: false } }),
      countByField(User, "status", { where: { isDeleted: false } }),
      User.findAll({
        attributes: ["roleId", [User.sequelize.fn("COUNT", User.sequelize.col("User.id")), "count"]],
        where: { isDeleted: false },
        include: [{ model: Role, as: "roleDetails", required: false, attributes: ["id", "name", "slug"] }],
        group: ["User.role_id", "roleDetails.id", "roleDetails.name", "roleDetails.slug"],
      }),
      Branch.count(),
      countByField(Branch, "status"),
      Task.count(),
      countByField(Task, "status"),
      countByField(Task, "priority"),
      Vehicle.count(),
      countByField(Vehicle, "status"),
      Asset.count(),
      countByField(Asset, "status"),
      FuelLog.count(),
      countByField(FuelLog, "approvalStatus"),
      DelegateLocation.count({
        where: {
          recordedAt: {
            [Op.gte]: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
      }),
      Task.findAll({
        limit: latestActivityLimit,
        order: [["createdAt", "DESC"]],
        include: [
          { model: User, as: "assignedBy", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
          { model: User, as: "assignedTo", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
        ],
      }),
      FuelLog.findAll({
        limit: latestActivityLimit,
        order: [["createdAt", "DESC"]],
        include: [
          { model: Vehicle, as: "vehicle", required: false },
          { model: User, as: "delegate", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
          { model: User, as: "user", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
        ],
      }),
    ]);

    const usersByRole = usersByRoleRows.reduce((summary, row) => {
      const role = row.roleDetails?.slug || row.roleDetails?.name || "unassigned";
      summary[role] = Number(row.get("count") || 0);
      return summary;
    }, {});

    const activeTasks = await Task.count({
      where: {
        status: {
          [Op.in]: ["pending", "in_progress"],
        },
      },
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Dashboard summary retrieved successfully",
      data: {
        users: {
          total: totalUsers,
          byStatus: usersByStatus,
          byRole: usersByRole,
        },
        branches: {
          total: totalBranches,
          byStatus: branchesByStatus,
        },
        tasks: {
          total: totalTasks,
          active: activeTasks,
          byStatus: tasksByStatus,
          byPriority: tasksByPriority,
        },
        vehicles: {
          total: totalVehicles,
          byStatus: vehiclesByStatus,
        },
        assets: {
          total: totalAssets,
          byStatus: assetsByStatus,
        },
        fuelLogs: {
          total: totalFuelLogs,
          byApprovalStatus: fuelLogsByApprovalStatus,
        },
        tracking: {
          today: todayTrackingCount,
        },
        latestActivity: {
          tasks: latestTasks,
          fuelLogs: latestFuelLogs,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};
