import { Op } from "sequelize";
import { Branch, Custody, Role, User, Vehicle, VehicleAssignment, VehicleCheck, VehicleHandover, VehicleStatusLog } from "../../../database/models/index.js";
import { sequelize } from "../../../database/config/database.js";
import { logActivity } from "../../services/audit.service.js";
import { notifyUser } from "../../services/notification.service.js";
import { AppError } from "../../utils/appError.js";
import { ApiFeatures } from "../../utils/apiFeatures.js";

const normalizeNullableText = (value) => (value === "" ? null : value);
const normalizeUploadPath = (filePath) => filePath.replaceAll("\\", "/");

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

    const roleName = String(req.user?.roleDetails?.name || "").toLowerCase();
    if (roleName === "supervisor") {
      const supervisor = await User.findByPk(req.user.id, {
        include: [{ model: Branch, as: "supervisedBranches" }]
      });
      const branchIds = supervisor.supervisedBranches?.map(b => b.id) || [];
      if (supervisor.branchId) {
        branchIds.push(supervisor.branchId);
      }
      apiFeatures.queryOptions.where.branchId = {
        [Op.in]: branchIds
      };
    }

    const options = {
      ...apiFeatures.getOptions(),
      include: vehicleInclude,
    };

    const { count, rows: vehicles } = await Vehicle.findAndCountAll(options);

    const vehiclesWithCustodian = await Promise.all(
      vehicles.map(async (v) => {
        const vehicleJson = v.toJSON();
        const holder = await getCurrentVehicleHolder(v.id);
        let custodian = null;
        if (holder?.holderId) {
          custodian = await User.findByPk(holder.holderId, {
            attributes: ["id", "name", "email", "phone", "profileImage"],
          });
        }
        vehicleJson.currentCustodian = custodian;
        return vehicleJson;
      })
    );

    return res.status(200).json({
      meta: {
        status: 200,
        success: true,
        ...apiFeatures.getPaginationMeta(count),
      },
      data: {
        length: vehiclesWithCustodian.length,
        vehicles: vehiclesWithCustodian,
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

    const roleName = String(req.user?.roleDetails?.name || req.user?.role || "").toLowerCase();
    
    // If the user is a supervisor, check if the vehicle belongs to one of their supervised branches
    if (roleName === "supervisor") {
      const supervisor = await User.findByPk(req.user.id, {
        include: [{ model: Branch, as: "supervisedBranches" }],
        transaction
      });
      const branchIds = supervisor.supervisedBranches?.map(b => b.id) || [];
      if (supervisor.branchId) {
        branchIds.push(supervisor.branchId);
      }
      if (!vehicle.branchId || !branchIds.includes(vehicle.branchId)) {
        await transaction.rollback();
        return next(new AppError("Forbidden: This vehicle does not belong to your supervised branches", 403));
      }
    }

    const openHolder = await getCurrentVehicleHolder(vehicle.id, transaction);
    const isSupervisorOrAdmin = roleName === "supervisor" || roleName === "admin" || roleName === "administrator";
    
    if (!isSupervisorOrAdmin) {
      if (!openHolder || openHolder.holderId !== req.user.id) {
        await transaction.rollback();
        return next(new AppError("You do not currently hold this vehicle to hand it over", 403));
      }
    }

    const handedOverById = openHolder?.handedOverById || req.user?.id || null;

    if (!handedOverById) {
      await transaction.rollback();
      return next(new AppError("Could not determine who handed over the vehicle", 400));
    }

    // Verify target user exists and is a representative/delegate
    const toUser = await User.findByPk(req.body.toUserId, {
      include: [{ model: Role, as: "roleDetails", required: false }],
      transaction
    });
    if (!toUser) {
      await transaction.rollback();
      return next(new AppError("Receiver user not found", 404));
    }
    const toUserRole = String(toUser.roleDetails?.slug || toUser.roleDetails?.name || toUser.role || "").toLowerCase();
    if (toUserRole !== "representative" && toUserRole !== "delegate" && toUserRole !== "rep") {
      await transaction.rollback();
      return next(new AppError("Vehicles can only be handed over to representatives/delegates", 400));
    }

    // Create a PENDING handover record
    const handover = await VehicleHandover.create(
      {
        vehicleId: vehicle.id,
        custodyId: null, // set to null until approved
        handedOverById,
        custodianId: req.body.toUserId,
        handedOverAt: new Date(),
        odometerReading: req.body.odometerReading,
        fuelLevel: req.body.fuelLevel,
        receiverNotes: normalizeNullableText(req.body.receiverNotes),
        hasIssue: req.body.hasIssue ?? false,
        status: "pending",
      },
      { transaction }
    );

    await logActivity(
      req,
      {
        action: "handover_initiated",
        module: "vehicles",
        targetType: "vehicle",
        targetId: vehicle.id,
        newValue: handover,
      },
      { transaction }
    );

    await transaction.commit();

    // Notify the receiving user
    await notifyUser(
      req.body.toUserId,
      {
        title: "Vehicle handover requested",
        body: `Vehicle ${vehicle.plateNumber} has been handed over to you. Please accept and inspect.`,
        type: "vehicle_handover_requested",
        payload: {
          vehicleId: vehicle.id,
          handoverId: handover.id,
        },
      },
      { io: req.app.get("io") }
    );

    const createdHandover = await VehicleHandover.findByPk(handover.id, {
      include: [
        { model: User, as: "handedOverBy", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
        { model: User, as: "custodian", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
      ],
    });

    return res.status(201).json({
      meta: { status: 201, success: true },
      message: "Vehicle handover initiated successfully and is pending receiver acceptance",
      data: { handover: createdHandover },
    });
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
};

export const listPendingHandovers = async (req, res, next) => {
  try {
    const handovers = await VehicleHandover.findAll({
      where: {
        custodianId: req.user.id,
        status: "pending",
      },
      include: [
        { model: Vehicle, as: "vehicle", include: vehicleInclude },
        { model: User, as: "handedOverBy", attributes: ["id", "name", "email", "phone", "profileImage"] },
      ],
      order: [["handedOverAt", "DESC"]],
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: { handovers },
    });
  } catch (error) {
    return next(error);
  }
};

export const acceptHandover = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const handoverId = Number(req.params.handoverId);
    const handover = await VehicleHandover.findByPk(handoverId, { transaction });

    if (!handover) {
      await transaction.rollback();
      return next(new AppError("Handover request not found", 404));
    }

    if (handover.status !== "pending") {
      await transaction.rollback();
      return next(new AppError(`Handover is already ${handover.status}`, 400));
    }

    if (handover.custodianId !== req.user.id) {
      await transaction.rollback();
      return next(new AppError("You are not authorized to accept this handover", 403));
    }

    const vehicle = await Vehicle.findByPk(handover.vehicleId, { transaction });
    if (!vehicle) {
      await transaction.rollback();
      return next(new AppError("Vehicle not found", 404));
    }

    // Determine old custody record
    const openHolder = await getCurrentVehicleHolder(vehicle.id, transaction);
    const oldValue = {
      vehicle: vehicle.toJSON(),
      holder: openHolder?.row?.toJSON?.() || null,
    };

    // Close previous custody (if any)
    if (openHolder?.source === "custody") {
      await openHolder.row.update(
        {
          returnedAt: new Date(),
          conditionOnReturn: normalizeNullableText(req.body.receiverNotes) || handover.receiverNotes,
        },
        { transaction }
      );
    }

    // Save image path if uploaded
    let handoverImagePath = null;
    if (req.file) {
      handoverImagePath = normalizeUploadPath(req.file.path);
    }

    // Create new active Custody record
    const custody = await Custody.create(
      {
        custodianId: handover.custodianId,
        itemType: "vehicle",
        itemId: vehicle.id,
        assignedBy: handover.handedOverById,
        assignedAt: new Date(),
        handoverOdometer: handover.odometerReading,
        handoverFuelLevel: handover.fuelLevel,
        receiverNotes: normalizeNullableText(req.body.receiverNotes) || handover.receiverNotes,
        hasReceiverIssue: handover.hasIssue,
        notes: normalizeNullableText(req.body.receiverNotes) || handover.receiverNotes,
      },
      { transaction }
    );

    // Update handover status to approved and associate custodyId and handoverImage
    await handover.update(
      {
        status: "approved",
        custodyId: custody.id,
        handoverImage: handoverImagePath,
        receiverNotes: normalizeNullableText(req.body.receiverNotes) || handover.receiverNotes,
      },
      { transaction }
    );

    // Update vehicle holder status and current odometer
    await vehicle.update(
      {
        status: "assigned",
        currentOdometer: handover.odometerReading,
      },
      { transaction }
    );

    await logActivity(
      req,
      {
        action: "handover_approved",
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

    // Notify the initiator of the handover
    await notifyUser(
      handover.handedOverById,
      {
        title: "Vehicle handover accepted",
        body: `Your vehicle handover request for ${vehicle.plateNumber} has been accepted.`,
        type: "vehicle_handover_accepted",
        payload: {
          vehicleId: vehicle.id,
          handoverId: handover.id,
        },
      },
      { io: req.app.get("io") }
    );

    // Notify branch supervisors if there was an issue reported
    if (handover.hasIssue) {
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
                custodianId: handover.custodianId,
                notes: handover.receiverNotes,
              },
            },
            { io: req.app.get("io") }
          )
        )
      );
    }

    const completedHandover = await VehicleHandover.findByPk(handover.id, {
      include: [
        { model: User, as: "handedOverBy", attributes: ["id", "name", "email", "phone", "profileImage"] },
        { model: User, as: "custodian", attributes: ["id", "name", "email", "phone", "profileImage"] },
        { model: Custody, as: "custody" },
      ],
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Vehicle handover accepted and custody transferred successfully",
      data: { handover: completedHandover },
    });
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
};

export const rejectHandover = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const handoverId = Number(req.params.handoverId);
    const handover = await VehicleHandover.findByPk(handoverId, { transaction });

    if (!handover) {
      await transaction.rollback();
      return next(new AppError("Handover request not found", 404));
    }

    if (handover.status !== "pending") {
      await transaction.rollback();
      return next(new AppError(`Handover is already ${handover.status}`, 400));
    }

    if (handover.custodianId !== req.user.id) {
      await transaction.rollback();
      return next(new AppError("You are not authorized to reject this handover", 403));
    }

    const vehicle = await Vehicle.findByPk(handover.vehicleId, { transaction });
    if (!vehicle) {
      await transaction.rollback();
      return next(new AppError("Vehicle not found", 404));
    }

    // Update status to rejected
    await handover.update(
      {
        status: "rejected",
        receiverNotes: normalizeNullableText(req.body.receiverNotes) || "Rejected by receiver",
      },
      { transaction }
    );

    await logActivity(
      req,
      {
        action: "handover_rejected",
        module: "vehicles",
        targetType: "vehicle",
        targetId: vehicle.id,
        newValue: handover,
      },
      { transaction }
    );

    await transaction.commit();

    // Notify the initiator of the handover rejection
    await notifyUser(
      handover.handedOverById,
      {
        title: "Vehicle handover rejected",
        body: `Your vehicle handover request for ${vehicle.plateNumber} was rejected.`,
        type: "vehicle_handover_rejected",
        payload: {
          vehicleId: vehicle.id,
          handoverId: handover.id,
          notes: req.body.receiverNotes,
        },
      },
      { io: req.app.get("io") }
    );

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Vehicle handover request rejected successfully",
      data: { handover },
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

export const getMyVehicle = async (req, res, next) => {
  try {
    const custody = await Custody.findOne({
      where: {
        custodianId: req.user.id,
        itemType: "vehicle",
        returnedAt: null,
      },
      order: [["assignedAt", "DESC"]],
    });

    if (!custody) {
      return res.status(200).json({
        meta: { status: 200, success: true },
        data: { vehicle: null }
      });
    }

    const vehicle = await Vehicle.findByPk(custody.itemId, {
      include: [{ model: Branch, as: "branch", required: false }]
    });

    if (!vehicle) {
      return res.status(200).json({
        meta: { status: 200, success: true },
        data: { vehicle: null }
      });
    }

    const vehicleJson = vehicle.toJSON();
    vehicleJson.currentCustodian = req.user;

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: { vehicle: vehicleJson }
    });
  } catch (error) {
    return next(error);
  }
};
