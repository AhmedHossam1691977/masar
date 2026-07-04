import { Branch, SupervisorDelegate, User } from "../../../database/models/index.js";
import { logActivity } from "../../services/audit.service.js";
import { AppError } from "../../utils/appError.js";
import { ApiFeatures } from "../../utils/apiFeatures.js";

const userPreviewAttributes = ["id", "name", "email", "phone", "profileImage", "branchId"];

const supervisorDelegateInclude = [
  { model: User, as: "supervisor", required: false, attributes: userPreviewAttributes },
  { model: User, as: "delegate", required: false, attributes: userPreviewAttributes, include: [{ model: Branch, as: "directBranch", required: false }] },
];

const ensureMappingIsValid = async (supervisorId, delegateId) => {
  if (String(supervisorId) === String(delegateId)) {
    throw new AppError("Supervisor and delegate cannot be the same user", 400);
  }

  const supervisor = await User.findByPk(supervisorId, {
    attributes: userPreviewAttributes,
    include: [{ model: Branch, as: "supervisedBranches", required: false, through: { attributes: ["relationType"] } }],
  });

  if (!supervisor) {
    throw new AppError("Supervisor user not found", 404);
  }

  const delegate = await User.findByPk(delegateId, {
    attributes: userPreviewAttributes,
    include: [{ model: Branch, as: "directBranch", required: false }],
  });

  if (!delegate) {
    throw new AppError("Delegate user not found", 404);
  }

  if (!delegate.branchId) {
    throw new AppError("Delegate must belong to a branch before assigning a supervisor", 400);
  }

  const isSupervisorAssignedToDelegateBranch = (supervisor.supervisedBranches || []).some(
    (branch) => String(branch.id) === String(delegate.branchId)
  );

  if (!isSupervisorAssignedToDelegateBranch) {
    throw new AppError("Supervisor must be assigned to the delegate's branch before linking the delegate", 400);
  }

  return { supervisor, delegate };
};

export const allSupervisorDelegates = async (req, res, next) => {
  try {
    const apiFeatures = new ApiFeatures(req.query, SupervisorDelegate).fields().filter().sort().pagination();

    if (!apiFeatures.queryOptions.order.length) {
      apiFeatures.queryOptions.order = [["createdAt", "DESC"]];
    }

    const { count, rows } = await SupervisorDelegate.findAndCountAll({
      ...apiFeatures.getOptions(),
      include: supervisorDelegateInclude,
    });

    return res.status(200).json({
      meta: {
        status: 200,
        success: true,
        ...apiFeatures.getPaginationMeta(count),
      },
      data: {
        length: rows.length,
        mappings: rows,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const createSupervisorDelegate = async (req, res, next) => {
  try {
    await ensureMappingIsValid(req.body.supervisorId, req.body.delegateId);

    const [mapping, created] = await SupervisorDelegate.findOrCreate({
      where: {
        supervisorId: req.body.supervisorId,
        delegateId: req.body.delegateId,
      },
      defaults: {
        supervisorId: req.body.supervisorId,
        delegateId: req.body.delegateId,
        isActive: true,
      },
    });

    const oldValue = created ? null : mapping.toJSON();

    if (!mapping.isActive) {
      await mapping.update({ isActive: true });
    }

    const createdMapping = await SupervisorDelegate.findByPk(mapping.id, {
      include: supervisorDelegateInclude,
    });
    await logActivity(req, {
      action: created ? "created" : "updated",
      module: "supervisor-delegates",
      targetType: "supervisor_delegate",
      targetId: mapping.id,
      oldValue,
      newValue: createdMapping,
    });

    return res.status(201).json({
      meta: { status: 201, success: true },
      message: "Supervisor-delegate mapping created successfully",
      data: { mapping: createdMapping },
    });
  } catch (error) {
    return next(error);
  }
};

export const oneSupervisorDelegate = async (req, res, next) => {
  try {
    const mapping = await SupervisorDelegate.findByPk(req.params.id, {
      include: supervisorDelegateInclude,
    });

    if (!mapping) {
      return next(new AppError("Supervisor-delegate mapping not found", 404));
    }

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: { mapping },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateSupervisorDelegate = async (req, res, next) => {
  try {
    const mapping = await SupervisorDelegate.findByPk(req.params.id);

    if (!mapping) {
      return next(new AppError("Supervisor-delegate mapping not found", 404));
    }

    const oldValue = mapping.toJSON();
    await mapping.update({
      isActive: req.body.isActive,
    });

    const updatedMapping = await SupervisorDelegate.findByPk(mapping.id, {
      include: supervisorDelegateInclude,
    });
    await logActivity(req, {
      action: "updated",
      module: "supervisor-delegates",
      targetType: "supervisor_delegate",
      targetId: mapping.id,
      oldValue,
      newValue: updatedMapping,
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Supervisor-delegate mapping updated successfully",
      data: { mapping: updatedMapping },
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteSupervisorDelegate = async (req, res, next) => {
  try {
    const mapping = await SupervisorDelegate.findByPk(req.params.id);

    if (!mapping) {
      return next(new AppError("Supervisor-delegate mapping not found", 404));
    }

    const oldValue = mapping.toJSON();
    await mapping.destroy();
    await logActivity(req, {
      action: "deleted",
      module: "supervisor-delegates",
      targetType: "supervisor_delegate",
      targetId: mapping.id,
      oldValue,
      newValue: null,
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Supervisor-delegate mapping deleted successfully",
      data: null,
    });
  } catch (error) {
    return next(error);
  }
};

export const delegatesForSupervisor = async (req, res, next) => {
  try {
    const supervisor = await User.findByPk(req.params.id, {
      attributes: userPreviewAttributes,
      include: [
        {
          model: User,
          as: "delegates",
          required: false,
          through: { attributes: ["id", "isActive", "createdAt", "updatedAt"] },
          attributes: userPreviewAttributes,
          include: [{ model: Branch, as: "directBranch", required: false }],
        },
      ],
    });

    if (!supervisor) {
      return next(new AppError("Supervisor user not found", 404));
    }

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: {
        supervisor,
        length: supervisor.delegates?.length || 0,
        delegates: supervisor.delegates || [],
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const supervisorsForDelegate = async (req, res, next) => {
  try {
    const delegate = await User.findByPk(req.params.id, {
      attributes: userPreviewAttributes,
      include: [
        {
          model: User,
          as: "supervisors",
          required: false,
          through: { attributes: ["id", "isActive", "createdAt", "updatedAt"] },
          attributes: userPreviewAttributes,
          include: [{ model: Branch, as: "supervisedBranches", required: false, through: { attributes: ["relationType"] } }],
        },
        { model: Branch, as: "directBranch", required: false },
      ],
    });

    if (!delegate) {
      return next(new AppError("Delegate user not found", 404));
    }

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: {
        delegate,
        length: delegate.supervisors?.length || 0,
        supervisors: delegate.supervisors || [],
      },
    });
  } catch (error) {
    return next(error);
  }
};
