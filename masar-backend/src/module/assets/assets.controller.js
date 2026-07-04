import { Op } from "sequelize";
import { Asset, AssetAssignment, Branch, User } from "../../../database/models/index.js";
import { sequelize } from "../../../database/config/database.js";
import { logActivity } from "../../services/audit.service.js";
import { notifyUser } from "../../services/notification.service.js";
import { AppError } from "../../utils/appError.js";
import { ApiFeatures } from "../../utils/apiFeatures.js";

const normalizeNullableText = (value) => (value === "" ? null : value);

const assetInclude = [{ model: Branch, as: "branch", required: false }];

const assetDetailsInclude = [
  ...assetInclude,
  {
    model: AssetAssignment,
    as: "assignments",
    required: false,
    separate: true,
    order: [["assignedAt", "DESC"]],
    include: [
      { model: User, as: "user", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
      { model: User, as: "assignedBy", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
    ],
  },
];

const buildAssetPayload = (body) => ({
  ...body,
  type: normalizeNullableText(body.type) || "other",
  serialNumber: normalizeNullableText(body.serialNumber),
  branchId: body.branchId ?? null,
  value: body.value ?? null,
  notes: normalizeNullableText(body.notes),
});

const getOpenAssetAssignment = (assetId, transaction) =>
  AssetAssignment.findOne({
    where: {
      assetId,
      returnedAt: null,
    },
    order: [["assignedAt", "DESC"]],
    transaction,
  });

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

export const createAsset = async (req, res, next) => {
  try {
    const asset = await Asset.create(buildAssetPayload(req.body));
    await logActivity(req, {
      action: "created",
      module: "assets",
      targetType: "asset",
      targetId: asset.id,
      newValue: asset,
    });

    const createdAsset = await Asset.findByPk(asset.id, {
      include: assetInclude,
    });

    return res.status(201).json({
      meta: { status: 201, success: true },
      message: "Asset created successfully",
      data: { asset: createdAsset },
    });
  } catch (error) {
    return next(error);
  }
};

export const allAssets = async (req, res, next) => {
  try {
    const apiFeatures = new ApiFeatures(req.query, Asset)
      .fields()
      .search(["name", "type", "serialNumber", "status", "notes"])
      .filter()
      .sort()
      .pagination();

    const options = {
      ...apiFeatures.getOptions(),
      include: assetInclude,
    };

    const { count, rows: assets } = await Asset.findAndCountAll(options);

    return res.status(200).json({
      meta: {
        status: 200,
        success: true,
        ...apiFeatures.getPaginationMeta(count),
      },
      data: {
        length: assets.length,
        assets,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const oneAsset = async (req, res, next) => {
  try {
    const asset = await Asset.findByPk(req.params.id, {
      include: assetDetailsInclude,
    });

    if (!asset) {
      return next(new AppError("Asset not found", 404));
    }

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: { asset },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateAsset = async (req, res, next) => {
  try {
    const asset = await Asset.findByPk(req.params.id);

    if (!asset) {
      return next(new AppError("Asset not found", 404));
    }

    const oldValue = asset.toJSON();
    await asset.update(buildAssetPayload(req.body));
    await logActivity(req, {
      action: "updated",
      module: "assets",
      targetType: "asset",
      targetId: asset.id,
      oldValue,
      newValue: asset,
    });

    const updatedAsset = await Asset.findByPk(asset.id, {
      include: assetInclude,
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Asset updated successfully",
      data: { asset: updatedAsset },
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteAsset = async (req, res, next) => {
  try {
    const asset = await Asset.findByPk(req.params.id);

    if (!asset) {
      return next(new AppError("Asset not found", 404));
    }

    const oldValue = asset.toJSON();
    await asset.destroy();
    await logActivity(req, {
      action: "deleted",
      module: "assets",
      targetType: "asset",
      targetId: asset.id,
      oldValue,
      newValue: null,
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Asset deleted successfully",
      data: null,
    });
  } catch (error) {
    return next(error);
  }
};

export const assignAsset = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const asset = await Asset.findByPk(req.params.id, { transaction });

    if (!asset) {
      await transaction.rollback();
      return next(new AppError("Asset not found", 404));
    }

    const openAssignment = await getOpenAssetAssignment(asset.id, transaction);
    const oldValue = {
      asset: asset.toJSON(),
      openAssignment: openAssignment?.toJSON?.() || null,
    };

    if (openAssignment) {
      await openAssignment.update(
        {
          returnedAt: new Date(),
          returnNotes: "Auto-closed before new assignment",
        },
        { transaction }
      );
    }

    const assignment = await AssetAssignment.create(
      {
        assetId: asset.id,
        userId: req.body.userId,
        assignedById: req.user.id,
        assignedAt: new Date(),
        receivedAt: new Date(),
        handoverNotes: normalizeNullableText(req.body.handoverNotes),
      },
      { transaction }
    );

    await asset.update(
      {
        status: "assigned",
      },
      { transaction }
    );

    await logActivity(
      req,
      {
        action: "assigned",
        module: "assets",
        targetType: "asset",
        targetId: asset.id,
        oldValue,
        newValue: {
          asset,
          assignment,
        },
      },
      { transaction }
    );

    await transaction.commit();

    const createdAssignment = await AssetAssignment.findByPk(assignment.id, {
      include: [
        { model: User, as: "user", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
        { model: User, as: "assignedBy", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
        { model: Asset, as: "asset", required: false },
      ],
    });

    return res.status(201).json({
      meta: { status: 201, success: true },
      message: "Asset assigned successfully",
      data: { assignment: createdAssignment },
    });
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
};

export const returnAsset = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const asset = await Asset.findByPk(req.params.id, { transaction });

    if (!asset) {
      await transaction.rollback();
      return next(new AppError("Asset not found", 404));
    }

    const openAssignment = await getOpenAssetAssignment(asset.id, transaction);

    if (!openAssignment) {
      await transaction.rollback();
      return next(new AppError("No open asset assignment found", 404));
    }

    const oldValue = {
      asset: asset.toJSON(),
      assignment: openAssignment.toJSON(),
    };
    await openAssignment.update(
      {
        returnedAt: new Date(),
        returnNotes: normalizeNullableText(req.body.returnNotes),
      },
      { transaction }
    );

    await asset.update(
      {
        status: "returned",
      },
      { transaction }
    );

    await logActivity(
      req,
      {
        action: "returned",
        module: "assets",
        targetType: "asset",
        targetId: asset.id,
        oldValue,
        newValue: {
          asset,
          assignment: openAssignment,
        },
      },
      { transaction }
    );

    await transaction.commit();

    const returnNotes = normalizeNullableText(req.body.returnNotes);

    if (returnNotes) {
      const supervisorIds = await getBranchSupervisorIds(asset.branchId);
      const recipientIds = supervisorIds.length ? supervisorIds : [openAssignment.assignedById].filter(Boolean);

      await Promise.all(
        recipientIds.map((recipientId) =>
          notifyUser(
            recipientId,
            {
              title: "Asset returned with notes",
              body: asset.name,
              type: "asset_return_issue",
              payload: {
                assetId: asset.id,
                assignmentId: openAssignment.id,
                userId: openAssignment.userId,
                notes: returnNotes,
              },
            },
            { io: req.app.get("io") }
          )
        )
      );
    }

    const returnedAssignment = await AssetAssignment.findByPk(openAssignment.id, {
      include: [
        { model: User, as: "user", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
        { model: User, as: "assignedBy", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
        { model: Asset, as: "asset", required: false },
      ],
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Asset returned successfully",
      data: { assignment: returnedAssignment },
    });
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
};

export const assetAssignments = async (req, res, next) => {
  try {
    const asset = await Asset.findByPk(req.params.id, {
      attributes: ["id", "name", "type", "serialNumber", "status"],
    });

    if (!asset) {
      return next(new AppError("Asset not found", 404));
    }

    const apiFeatures = new ApiFeatures(req.query, AssetAssignment)
      .fields()
      .search(["handoverNotes", "returnNotes"])
      .filter()
      .sort()
      .pagination();

    apiFeatures.queryOptions.where.assetId = asset.id;

    if (req.query.userId) {
      apiFeatures.queryOptions.where.userId = req.query.userId;
    }

    if (req.query.returnedAt !== undefined) {
      apiFeatures.queryOptions.where.returnedAt = req.query.returnedAt ? { [Op.ne]: null } : null;
    }

    if (!apiFeatures.queryOptions.order.length) {
      apiFeatures.queryOptions.order = [["assignedAt", "DESC"]];
    }

    const { count, rows: assignments } = await AssetAssignment.findAndCountAll({
      ...apiFeatures.getOptions(),
      include: [
        { model: User, as: "user", required: false, attributes: ["id", "name", "email", "phone", "profileImage"] },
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
        asset,
        length: assignments.length,
        assignments,
      },
    });
  } catch (error) {
    return next(error);
  }
};
