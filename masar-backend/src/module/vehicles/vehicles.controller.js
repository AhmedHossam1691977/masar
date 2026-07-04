import { Op } from "sequelize";
import { Branch, Custody, User, Vehicle, VehicleAssignment, VehicleCheck, VehicleHandover, VehicleStatusLog } from "../../../database/models/index.js";
import { sequelize } from "../../../database/config/database.js";
import { logActivity } from "../../services/audit.service.js";
import { notifyUser } from "../../services/notification.service.js";
import { AppError } from "../../utils/appError.js";
import { ApiFeatures } from "../../utils/apiFeatures.js";

const normalizeNullableText = (value) => (value === "" ? null : value);

const vehicleInclude = [{ model: Branch, as: "branch", required: false }];

const vehicleHistoryInclude = [
  ...vehicleInclude,
  {
    model: VehicleAssignment,
    as: "assignments",
    required: false,
    separate: true,
    order: [["assignedAt", "DESC"]],
    include: [
      { model: User, as: "delegate", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
      { model: User, as: "assignedBy", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
    ],
  },
  {
    model: VehicleCheck,
    as: "checks",
    required: false,
    separate: true,
    order: [["checkedAt", "DESC"]],
    include: [{ model: User, as: "checkedBy", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] }],
  },
  {
    model: VehicleStatusLog,
    as: "statusLogs",
    required: false,
    separate: true,
    order: [["recordedAt", "DESC"]],
    include: [{ model: User, as: "reporter", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] }],
  },
];

const handoverHistoryInclude = [
  {
    model: VehicleHandover,
    as: "handovers",
    required: false,
    separate: true,
    order: [["handedOverAt", "DESC"]],
    include: [
      { model: User, as: "handedOverBy", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
      { model: User, as: "custodian", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
      { model: Custody, as: "custody", required: false },
    ],
  },
];

const buildVehiclePayload = (body) => ({
  ...body,
  brand: normalizeNullableText(body.brand),
  model: normalizeNullableText(body.model),
  year: body.year ?? null,
  color: normalizeNullableText(body.color),
  branchId: body.branchId ?? null,
  currentOdometer: body.currentOdometer ?? null,
  notes: normalizeNullableText(body.notes),
});

const getCurrentVehicleHolder = async (vehicleId, transaction) => {
  const openCustody = await Custody.findOne({
    where: {
      itemType: "vehicle",
      itemId: vehicleId,
      returnedAt: null,
    },
    order: [["assignedAt", "DESC"]],
    transaction,
  });

  if (openCustody) {
    return {
      source: "custody",
      row: openCustody,
      holderId: openCustody.custodianId,
      handedOverById: openCustody.custodianId,
    };
  }

  return null;
};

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

export const createVehicle = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.create(buildVehiclePayload(req.body));
    await logActivity(req, {
      action: "created",
      module: "vehicles",
      targetType: "vehicle",
      targetId: vehicle.id,
      newValue: vehicle,
    });

    const createdVehicle = await Vehicle.findByPk(vehicle.id, {
      include: vehicleInclude,
    });

    return res.status(201).json({
      meta: { status: 201, success: true },
      message: "Vehicle created successfully",
      data: { vehicle: createdVehicle },
    });
  } catch (error) {
    return next(error);
  }
};

export const allVehicles = async (req, res, next) => {
  try {
    const apiFeatures = new ApiFeatures(req.query, Vehicle)
      .fields()
      .search(["plateNumber", "brand", "model", "color", "status", "notes"])
      .filter()
      .sort()
      .pagination();

    const options = {
      ...apiFeatures.getOptions(),
      include: vehicleInclude,
    };

    const { count, rows: vehicles } = await Vehicle.findAndCountAll(options);

    return res.status(200).json({
      meta: {
        status: 200,
        success: true,
        ...apiFeatures.getPaginationMeta(count),
      },
      data: {
        length: vehicles.length,
        vehicles,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const oneVehicle = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findByPk(req.params.id, {
      include: vehicleHistoryInclude,
    });

    if (!vehicle) {
      return next(new AppError("Vehicle not found", 404));
    }

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: { vehicle },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateVehicle = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findByPk(req.params.id);

    if (!vehicle) {
      return next(new AppError("Vehicle not found", 404));
    }

    const oldValue = vehicle.toJSON();
    await vehicle.update(buildVehiclePayload(req.body));
    await logActivity(req, {
      action: "updated",
      module: "vehicles",
      targetType: "vehicle",
      targetId: vehicle.id,
      oldValue,
      newValue: vehicle,
    });

    const updatedVehicle = await Vehicle.findByPk(vehicle.id, {
      include: vehicleInclude,
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Vehicle updated successfully",
      data: { vehicle: updatedVehicle },
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteVehicle = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findByPk(req.params.id);

    if (!vehicle) {
      return next(new AppError("Vehicle not found", 404));
    }

    const oldValue = vehicle.toJSON();
    await vehicle.destroy();
    await logActivity(req, {
      action: "deleted",
      module: "vehicles",
      targetType: "vehicle",
      targetId: vehicle.id,
      oldValue,
      newValue: null,
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Vehicle deleted successfully",
      data: null,
    });
  } catch (error) {
    return next(error);
  }
};

export const currentVehicleHolder = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findByPk(req.params.id, {
      include: vehicleInclude,
    });

    if (!vehicle) {
      return next(new AppError("Vehicle not found", 404));
    }

    const holder = await getCurrentVehicleHolder(vehicle.id);

    let holderUser = null;

    if (holder?.holderId) {
      holderUser = await User.findByPk(holder.holderId, {
        attributes: ["id", "name", "email", "phone", "profileImage"],
      });
    }

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: {
        vehicle,
        currentHolder: holderUser,
        currentStatus: holder?.source || null,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const createVehicleCheck = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findByPk(req.params.id);

    if (!vehicle) {
      return next(new AppError("Vehicle not found", 404));
    }

    const check = await VehicleCheck.create({
      vehicleId: vehicle.id,
      checkedById: req.user.id,
      odometer: req.body.odometer ?? null,
      fuelLevel: req.body.fuelLevel ?? null,
      condition: req.body.condition,
      notes: normalizeNullableText(req.body.notes),
      checkedAt: req.body.checkedAt ?? undefined,
    });
    await logActivity(req, {
      action: "checked",
      module: "vehicles",
      targetType: "vehicle_check",
      targetId: check.id,
      newValue: check,
    });

    const createdCheck = await VehicleCheck.findByPk(check.id, {
      include: [{ model: User, as: "checkedBy", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] }],
    });

    return res.status(201).json({
      meta: { status: 201, success: true },
      message: "Vehicle check logged successfully",
      data: { check: createdCheck },
    });
  } catch (error) {
    return next(error);
  }
};

export const createVehicleStatusLog = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findByPk(req.params.id);

    if (!vehicle) {
      return next(new AppError("Vehicle not found", 404));
    }

    const oldVehicleValue = vehicle.toJSON();
    const statusLog = await VehicleStatusLog.create({
      vehicleId: vehicle.id,
      reportedBy: req.user.id,
      status: req.body.status,
      odometerReading: req.body.odometerReading ?? null,
      notes: normalizeNullableText(req.body.notes),
      recordedAt: req.body.recordedAt ?? undefined,
    });

    await vehicle.update({
      status: req.body.status,
      currentOdometer: req.body.odometerReading ?? vehicle.currentOdometer,
    });
    await logActivity(req, {
      action: "status_log",
      module: "vehicles",
      targetType: "vehicle_status_log",
      targetId: statusLog.id,
      oldValue: oldVehicleValue,
      newValue: {
        vehicle,
        statusLog,
      },
    });

    const createdStatusLog = await VehicleStatusLog.findByPk(statusLog.id, {
      include: [{ model: User, as: "reporter", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] }],
    });

    return res.status(201).json({
      meta: { status: 201, success: true },
      message: "Vehicle status logged successfully",
      data: { statusLog: createdStatusLog },
    });
  } catch (error) {
    return next(error);
  }
};

export const handoverVehicle = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const routeVehicleId = Number(req.params.id);
    const bodyVehicleId = Number(req.body.vehicleId);

    if (routeVehicleId !== bodyVehicleId) {
      await transaction.rollback();
      return next(new AppError("Vehicle id mismatch between route and body", 400));
    }

    const vehicle = await Vehicle.findByPk(routeVehicleId, { transaction });

    if (!vehicle) {
      await transaction.rollback();
      return next(new AppError("Vehicle not found", 404));
    }

    const openHolder = await getCurrentVehicleHolder(vehicle.id, transaction);
    const handedOverById = openHolder?.handedOverById || req.user?.id || null;
    const oldValue = {
      vehicle: vehicle.toJSON(),
      holder: openHolder?.row?.toJSON?.() || null,
    };

    if (!handedOverById) {
      await transaction.rollback();
      return next(new AppError("Could not determine who handed over the vehicle", 400));
    }

    if (openHolder?.source === "custody") {
      await openHolder.row.update(
        {
          returnedAt: new Date(),
          conditionOnReturn: normalizeNullableText(req.body.receiverNotes),
        },
        { transaction }
      );
    }

    const custody = await Custody.create(
      {
        custodianId: req.body.toUserId,
        itemType: "vehicle",
        itemId: vehicle.id,
        assignedBy: handedOverById,
        assignedAt: new Date(),
        handoverOdometer: req.body.odometerReading,
        handoverFuelLevel: req.body.fuelLevel,
        receiverNotes: normalizeNullableText(req.body.receiverNotes),
        hasReceiverIssue: req.body.hasIssue,
        notes: normalizeNullableText(req.body.receiverNotes),
      },
      { transaction }
    );

    const handover = await VehicleHandover.create(
      {
        vehicleId: vehicle.id,
        custodyId: custody.id,
        handedOverById,
        custodianId: req.body.toUserId,
        handedOverAt: new Date(),
        odometerReading: req.body.odometerReading,
        fuelLevel: req.body.fuelLevel,
        receiverNotes: normalizeNullableText(req.body.receiverNotes),
        hasIssue: req.body.hasIssue,
      },
      { transaction }
    );

    await vehicle.update(
      {
        status: "assigned",
        currentOdometer: req.body.odometerReading,
      },
      { transaction }
    );

    await logActivity(
      req,
      {
        action: "handover",
        module: "vehicles",
        targetType: "vehicle",
        targetId: vehicle.id,
        oldValue,
        newValue: {
          vehicle,
          custody,
          handover,
        },
      },
      { transaction }
    );

    await transaction.commit();

    if (req.body.hasIssue) {
      const supervisorIds = await getBranchSupervisorIds(vehicle.branchId);

      await Promise.all(
        supervisorIds.map((supervisorId) =>
          notifyUser(
            supervisorId,
            {
              title: "Vehicle received with issue",
              body: vehicle.plateNumber,
              type: "vehicle_handover_issue",
              payload: {
                vehicleId: vehicle.id,
                handoverId: handover.id,
                custodyId: custody.id,
                custodianId: req.body.toUserId,
                notes: normalizeNullableText(req.body.receiverNotes),
              },
            },
            { io: req.app.get("io") }
          )
        )
      );
    }

    const createdHandover = await VehicleHandover.findByPk(handover.id, {
      include: [
        { model: User, as: "handedOverBy", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
        { model: User, as: "custodian", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
        { model: Custody, as: "custody", required: false },
      ],
    });

    return res.status(201).json({
      meta: { status: 201, success: true },
      message: "Vehicle handover completed successfully",
      data: { handover: createdHandover },
    });
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
};

export const vehicleHandoverHistory = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findByPk(req.params.id, {
      include: handoverHistoryInclude,
    });

    if (!vehicle) {
      return next(new AppError("Vehicle not found", 404));
    }

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: {
        vehicle: {
          id: vehicle.id,
          plateNumber: vehicle.plateNumber,
          brand: vehicle.brand,
          model: vehicle.model,
          status: vehicle.status,
        },
        handovers: vehicle.handovers || [],
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const listVehicleAssignments = async (req, res, next) => {
  try {
    // Deprecated as of 2026-07-03 — Custody + VehicleHandover is now the active vehicle-possession mechanism. This endpoint is retained read-only for historical data.
    const vehicle = await Vehicle.findByPk(req.params.id, {
      attributes: ["id", "plateNumber", "brand", "model", "status"],
    });

    if (!vehicle) {
      return next(new AppError("Vehicle not found", 404));
    }

    const apiFeatures = new ApiFeatures(req.query, VehicleAssignment)
      .fields()
      .search(["handoverNotes", "returnNotes"])
      .filter()
      .sort()
      .pagination();

    apiFeatures.queryOptions.where.vehicleId = vehicle.id;

    if (req.query.returnedAt !== undefined) {
      apiFeatures.queryOptions.where.returnedAt = req.query.returnedAt ? { [Op.ne]: null } : null;
    }

    if (!apiFeatures.queryOptions.order.length) {
      apiFeatures.queryOptions.order = [["assignedAt", "DESC"]];
    }

    const { count, rows: assignments } = await VehicleAssignment.findAndCountAll({
      ...apiFeatures.getOptions(),
      include: [
        { model: User, as: "delegate", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
        { model: User, as: "assignedBy", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
      ],
    });

    return res.status(200).json({
      meta: {
        status: 200,
        success: true,
        ...apiFeatures.getPaginationMeta(count),
      },
      data: {
        vehicle,
        length: assignments.length,
        assignments,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const listVehicleChecks = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findByPk(req.params.id, {
      attributes: ["id", "plateNumber", "brand", "model", "status"],
    });

    if (!vehicle) {
      return next(new AppError("Vehicle not found", 404));
    }

    const apiFeatures = new ApiFeatures(req.query, VehicleCheck)
      .fields()
      .search(["condition", "notes"])
      .filter()
      .sort()
      .pagination();

    apiFeatures.queryOptions.where.vehicleId = vehicle.id;

    if (!apiFeatures.queryOptions.order.length) {
      apiFeatures.queryOptions.order = [["checkedAt", "DESC"]];
    }

    const { count, rows: checks } = await VehicleCheck.findAndCountAll({
      ...apiFeatures.getOptions(),
      include: [{ model: User, as: "checkedBy", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] }],
    });

    return res.status(200).json({
      meta: {
        status: 200,
        success: true,
        ...apiFeatures.getPaginationMeta(count),
      },
      data: {
        vehicle,
        length: checks.length,
        checks,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const listVehicleStatusLogs = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findByPk(req.params.id, {
      attributes: ["id", "plateNumber", "brand", "model", "status"],
    });

    if (!vehicle) {
      return next(new AppError("Vehicle not found", 404));
    }

    const apiFeatures = new ApiFeatures(req.query, VehicleStatusLog)
      .fields()
      .search(["status", "notes"])
      .filter()
      .sort()
      .pagination();

    apiFeatures.queryOptions.where.vehicleId = vehicle.id;

    if (!apiFeatures.queryOptions.order.length) {
      apiFeatures.queryOptions.order = [["recordedAt", "DESC"]];
    }

    const { count, rows: statusLogs } = await VehicleStatusLog.findAndCountAll({
      ...apiFeatures.getOptions(),
      include: [{ model: User, as: "reporter", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] }],
    });

    return res.status(200).json({
      meta: {
        status: 200,
        success: true,
        ...apiFeatures.getPaginationMeta(count),
      },
      data: {
        vehicle,
        length: statusLogs.length,
        statusLogs,
      },
    });
  } catch (error) {
    return next(error);
  }
};
