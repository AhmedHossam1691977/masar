import { Op } from "sequelize";
import { Branch, FuelLog, User, Vehicle } from "../../../database/models/index.js";
import { logActivity } from "../../services/audit.service.js";
import { notifyUser } from "../../services/notification.service.js";
import { AppError } from "../../utils/appError.js";
import { ApiFeatures } from "../../utils/apiFeatures.js";

const fuelLogInclude = [
  { model: Vehicle, as: "vehicle", required: false },
  { model: User, as: "delegate", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
  { model: User, as: "user", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
  { model: User, as: "approver", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
];

const normalizeNullableText = (value) => (value === "" ? null : value);
const normalizeUploadPath = (filePath) => filePath.replaceAll("\\", "/");

const getBranchSupervisorIds = async (branchId) => {
  if (!branchId) {
    return [];
  }

  const branch = await Branch.findByPk(branchId, {
    include: [
      { model: User, as: "supervisors", required: false, attributes: ["id"], through: { attributes: [] } },
      { model: User, as: "primarySupervisor", required: false, attributes: ["id"] },
    ],
  });

  if (!branch) {
    return [];
  }

  const supervisorIds = new Set((branch.supervisors || []).map((supervisor) => supervisor.id));

  if (!supervisorIds.size && branch.primarySupervisor?.id) {
    supervisorIds.add(branch.primarySupervisor.id);
  }

  return [...supervisorIds];
};

const buildFuelLogPayload = (body, file, existingFuelLog = null) => {
  const receiptImagePath = file ? normalizeUploadPath(file.path) : null;

  return {
    ...body,
    userId: body.userId,
    delegateId: body.delegateId ?? null,
    stationName: normalizeNullableText(body.stationName),
    receiptImage: receiptImagePath || existingFuelLog?.receiptImage || null,
    receiptImageUrl: receiptImagePath || existingFuelLog?.receiptImageUrl || null,
    odometer: body.odometer ?? null,
    odometerReading: body.odometerReading ?? null,
    approvalStatus: body.approvalStatus ?? existingFuelLog?.approvalStatus ?? "pending",
    approvedBy: existingFuelLog?.approvedBy ?? null,
    approvedAt: existingFuelLog?.approvedAt ?? null,
    rejectionReason: existingFuelLog?.rejectionReason ?? null,
    fueledAt: body.fueledAt ?? undefined,
    recordedAt: body.recordedAt ?? null,
  };
};

export const createFuelLog = async (req, res, next) => {
  try {
    const fuelLog = await FuelLog.create(
      buildFuelLogPayload(
        {
          ...req.body,
          userId: req.user.id,
        },
        req.file
      )
    );

    const createdFuelLog = await FuelLog.findByPk(fuelLog.id, {
      include: fuelLogInclude,
    });
    await logActivity(req, {
      action: "created",
      module: "fuel-logs",
      targetType: "fuel_log",
      targetId: fuelLog.id,
      newValue: createdFuelLog,
    });

    const supervisorIds = await getBranchSupervisorIds(createdFuelLog.vehicle?.branchId);

    await Promise.all(
      supervisorIds.map((supervisorId) =>
        notifyUser(
          supervisorId,
          {
            title: "Fuel log awaiting approval",
            body: createdFuelLog.vehicle?.plateNumber || null,
            type: "fuel_log_created",
            payload: {
              fuelLogId: createdFuelLog.id,
              vehicleId: createdFuelLog.vehicleId,
              userId: createdFuelLog.userId,
              totalCost: createdFuelLog.totalCost,
            },
          },
          { io: req.app.get("io") }
        )
      )
    );

    return res.status(201).json({
      meta: { status: 201, success: true },
      message: "Fuel log created successfully",
      data: { fuelLog: createdFuelLog },
    });
  } catch (error) {
    return next(error);
  }
};

export const allFuelLogs = async (req, res, next) => {
  try {
    const apiFeatures = new ApiFeatures(req.query, FuelLog)
      .fields()
      .search(["stationName"])
      .filter()
      .sort()
      .pagination();

    if (req.query.vehicleId) {
      apiFeatures.queryOptions.where.vehicleId = req.query.vehicleId;
    }

    if (req.query.userId) {
      apiFeatures.queryOptions.where.userId = req.query.userId;
    }

    if (req.query.delegateId) {
      apiFeatures.queryOptions.where.delegateId = req.query.delegateId;
    }

    if (req.query.approvalStatus) {
      apiFeatures.queryOptions.where.approvalStatus = req.query.approvalStatus;
    }

    if (req.query.dateFrom || req.query.dateTo) {
      apiFeatures.queryOptions.where.fueledAt = {};

      if (req.query.dateFrom) {
        apiFeatures.queryOptions.where.fueledAt[Op.gte] = new Date(req.query.dateFrom);
      }

      if (req.query.dateTo) {
        apiFeatures.queryOptions.where.fueledAt[Op.lte] = new Date(req.query.dateTo);
      }
    }

    if (!apiFeatures.queryOptions.order.length) {
      apiFeatures.queryOptions.order = [["fueledAt", "DESC"]];
    }

    const { count, rows: fuelLogs } = await FuelLog.findAndCountAll({
      ...apiFeatures.getOptions(),
      include: fuelLogInclude,
    });

    return res.status(200).json({
      meta: {
        status: 200,
        success: true,
        ...apiFeatures.getPaginationMeta(count),
      },
      data: {
        length: fuelLogs.length,
        fuelLogs,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const approveFuelLog = async (req, res, next) => {
  try {
    const fuelLog = await FuelLog.findByPk(req.params.id);

    if (!fuelLog) {
      return next(new AppError("Fuel log not found", 404));
    }

    const oldValue = fuelLog.toJSON();
    const approvedAt = new Date();
    await fuelLog.update({
      approvedBy: req.user.id,
      approvalStatus: "approved",
      approvedAt,
      rejectionReason: null,
    });

    const approvedFuelLog = await FuelLog.findByPk(fuelLog.id, {
      include: fuelLogInclude,
    });
    await logActivity(req, {
      action: "approved",
      module: "fuel-logs",
      targetType: "fuel_log",
      targetId: fuelLog.id,
      oldValue,
      newValue: approvedFuelLog,
    });

    await notifyUser(
      fuelLog.userId,
      {
        title: "Fuel log approved",
        body: approvedFuelLog.vehicle?.plateNumber || null,
        type: "fuel_log_approved",
        payload: {
          fuelLogId: fuelLog.id,
          vehicleId: fuelLog.vehicleId,
          approvedBy: req.user.id,
          approvedAt,
          approvalStatus: "approved",
        },
      },
      { io: req.app.get("io") }
    );

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Fuel log approved successfully",
      data: { fuelLog: approvedFuelLog },
    });
  } catch (error) {
    return next(error);
  }
};

export const rejectFuelLog = async (req, res, next) => {
  try {
    const fuelLog = await FuelLog.findByPk(req.params.id);

    if (!fuelLog) {
      return next(new AppError("Fuel log not found", 404));
    }

    const oldValue = fuelLog.toJSON();
    const approvedAt = new Date();

    await fuelLog.update({
      approvedBy: req.user.id,
      approvalStatus: "rejected",
      approvedAt,
      rejectionReason: normalizeNullableText(req.body.rejectionReason),
    });

    const rejectedFuelLog = await FuelLog.findByPk(fuelLog.id, {
      include: fuelLogInclude,
    });

    await logActivity(req, {
      action: "rejected",
      module: "fuel-logs",
      targetType: "fuel_log",
      targetId: fuelLog.id,
      oldValue,
      newValue: rejectedFuelLog,
    });

    await notifyUser(
      fuelLog.userId,
      {
        title: "Fuel log rejected",
        body: rejectedFuelLog.vehicle?.plateNumber || null,
        type: "fuel_log_rejected",
        payload: {
          fuelLogId: fuelLog.id,
          vehicleId: fuelLog.vehicleId,
          approvedBy: req.user.id,
          approvedAt,
          approvalStatus: "rejected",
          rejectionReason: rejectedFuelLog.rejectionReason,
        },
      },
      { io: req.app.get("io") }
    );

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Fuel log rejected successfully",
      data: { fuelLog: rejectedFuelLog },
    });
  } catch (error) {
    return next(error);
  }
};

export const oneFuelLog = async (req, res, next) => {
  try {
    const fuelLog = await FuelLog.findByPk(req.params.id, {
      include: fuelLogInclude,
    });

    if (!fuelLog) {
      return next(new AppError("Fuel log not found", 404));
    }

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: { fuelLog },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateFuelLog = async (req, res, next) => {
  try {
    const fuelLog = await FuelLog.findByPk(req.params.id);

    if (!fuelLog) {
      return next(new AppError("Fuel log not found", 404));
    }

    const oldValue = fuelLog.toJSON();
    await fuelLog.update(
      buildFuelLogPayload(
        {
          vehicleId: req.body.vehicleId ?? fuelLog.vehicleId,
          delegateId: req.body.delegateId ?? fuelLog.delegateId,
          liters: req.body.liters ?? fuelLog.liters,
          pricePerLiter: req.body.pricePerLiter ?? fuelLog.pricePerLiter,
          totalCost: req.body.totalCost ?? fuelLog.totalCost,
          stationName: req.body.stationName ?? fuelLog.stationName,
          odometer: req.body.odometer ?? fuelLog.odometer,
          odometerReading: req.body.odometerReading ?? fuelLog.odometerReading,
          fueledAt: req.body.fueledAt ?? fuelLog.fueledAt,
          recordedAt: req.body.recordedAt ?? fuelLog.recordedAt,
          userId: fuelLog.userId,
        },
        req.file,
        fuelLog
      )
    );

    const updatedFuelLog = await FuelLog.findByPk(fuelLog.id, {
      include: fuelLogInclude,
    });
    await logActivity(req, {
      action: "updated",
      module: "fuel-logs",
      targetType: "fuel_log",
      targetId: fuelLog.id,
      oldValue,
      newValue: updatedFuelLog,
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Fuel log updated successfully",
      data: { fuelLog: updatedFuelLog },
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteFuelLog = async (req, res, next) => {
  try {
    const fuelLog = await FuelLog.findByPk(req.params.id);

    if (!fuelLog) {
      return next(new AppError("Fuel log not found", 404));
    }

    const oldValue = fuelLog.toJSON();
    await fuelLog.destroy();
    await logActivity(req, {
      action: "deleted",
      module: "fuel-logs",
      targetType: "fuel_log",
      targetId: fuelLog.id,
      oldValue,
      newValue: null,
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Fuel log deleted successfully",
      data: null,
    });
  } catch (error) {
    return next(error);
  }
};
