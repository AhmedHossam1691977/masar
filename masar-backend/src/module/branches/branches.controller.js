import { Op } from "sequelize";
import { Branch, BranchUser, Organization, Role, User } from "../../../database/models/index.js";
import { BRANCH_USER_RELATION_TYPES } from "../../../database/models/BranchUser.js";
import { notifyUser } from "../../services/notification.service.js";
import { logActivity } from "../../services/audit.service.js";
import { AppError } from "../../utils/appError.js";
import { ApiFeatures } from "../../utils/apiFeatures.js";

const supervisorUserAttributes = ["id", "name", "email", "phone", "profileImage", "roleId"];

const supervisorInclude = {
  model: User,
  as: "supervisors",
  attributes: supervisorUserAttributes,
  through: { attributes: ["relationType"] },
  required: false,
  include: [{ model: Role, as: "roleDetails", required: false }],
};

const memberUserAttributes = ["id", "name", "email", "phone", "profileImage", "roleId", "branchId"];

const branchInclude = [
  { model: Organization, as: "organization", required: false },
  supervisorInclude,
];

const normalizeNullableText = (value) => (value === "" ? null : value);

const buildBranchPayload = (body) => ({
  ...body,
  code: normalizeNullableText(body.code),
  address: normalizeNullableText(body.address),
  phone: normalizeNullableText(body.phone),
  email: normalizeNullableText(body.email),
  managerName: normalizeNullableText(body.managerName),
  notes: normalizeNullableText(body.notes),
  organizationId: body.organizationId ?? null,
  latitude: body.latitude ?? null,
  longitude: body.longitude ?? null,
});

const isSupervisorRole = (user) => {
  const slug = String(user?.roleDetails?.slug || "").toLowerCase();
  const name = String(user?.roleDetails?.name || "").toLowerCase();
  return slug === "supervisor" || name === "supervisor";
};

const getBranchById = (branchId) =>
  Branch.findByPk(branchId, {
    include: branchInclude,
  });

const getBranchWithMembersById = (branchId) =>
  Branch.findByPk(branchId, {
    include: [
      {
        model: User,
        as: "directUsers",
        attributes: memberUserAttributes,
        required: false,
        include: [
          { model: Role, as: "roleDetails", required: false },
          { model: Branch, as: "directBranch", required: false, attributes: ["id", "name", "code"] },
        ],
      },
    ],
  });

const getSupervisorUserById = async (userId) => {
  const user = await User.findByPk(userId, {
    attributes: supervisorUserAttributes,
    include: [{ model: Role, as: "roleDetails", required: false }],
  });

  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (!isSupervisorRole(user)) {
    throw new AppError("Selected user is not a supervisor", 400);
  }

  return user;
};

export const allBranches = async (req, res, next) => {
  try {
    const apiFeatures = new ApiFeatures(req.query, Branch)
      .fields()
      .search(["name", "code", "address", "phone", "email", "managerName", "status"])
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
      apiFeatures.queryOptions.where.id = {
        [Op.in]: branchIds
      };
    }

    const { count, rows: branches } = await Branch.findAndCountAll({
      ...apiFeatures.getOptions(),
      include: branchInclude,
    });

    return res.status(200).json({
      meta: {
        status: 200,
        success: true,
        ...apiFeatures.getPaginationMeta(count),
      },
      data: {
        length: branches.length,
        branches,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const createBranch = async (req, res, next) => {
  try {
    const branch = await Branch.create(buildBranchPayload(req.body));
    const createdBranch = await getBranchById(branch.id);
    await logActivity(req, {
      action: "created",
      module: "branches",
      targetType: "branch",
      targetId: branch.id,
      newValue: createdBranch,
    });

    return res.status(201).json({
      meta: { status: 201, success: true },
      message: "Branch created successfully",
      data: { branch: createdBranch },
    });
  } catch (error) {
    return next(error);
  }
};

export const oneBranch = async (req, res, next) => {
  try {
    const branch = await getBranchById(req.params.id);

    if (!branch) {
      return next(new AppError("Branch not found", 404));
    }

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: { branch },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateBranch = async (req, res, next) => {
  try {
    const branch = await Branch.findByPk(req.params.id);

    if (!branch) {
      return next(new AppError("Branch not found", 404));
    }

    const oldValue = branch.toJSON();
    await branch.update(buildBranchPayload(req.body));

    const updatedBranch = await getBranchById(branch.id);
    await logActivity(req, {
      action: "updated",
      module: "branches",
      targetType: "branch",
      targetId: branch.id,
      oldValue,
      newValue: updatedBranch,
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Branch updated successfully",
      data: { branch: updatedBranch },
    });
  } catch (error) {
    return next(error);
  }
};

export const assignBranchSupervisor = async (req, res, next) => {
  try {
    const branch = await Branch.findByPk(req.params.id);

    if (!branch) {
      return next(new AppError("Branch not found", 404));
    }

    const supervisor = await getSupervisorUserById(req.body.userId);
    const oldValue = branch.toJSON();

    await BranchUser.findOrCreate({
      where: {
        branchId: branch.id,
        userId: supervisor.id,
        relationType: BRANCH_USER_RELATION_TYPES.SUPERVISOR,
      },
      defaults: {
        branchId: branch.id,
        userId: supervisor.id,
        relationType: BRANCH_USER_RELATION_TYPES.SUPERVISOR,
      },
    });

    if (!branch.supervisorId) {
      await branch.update({
        supervisorId: supervisor.id,
      });
    }

    const updatedBranch = await getBranchById(branch.id);
    await logActivity(req, {
      action: "assigned",
      module: "branches",
      targetType: "branch",
      targetId: branch.id,
      oldValue,
      newValue: {
        branch: updatedBranch,
        supervisorId: supervisor.id,
      },
    });

    await notifyUser(supervisor.id, {
      title: "تعيين بالفرع / Branch Assigned",
      body: `لقد تم تعيينك كمشرف لفرع: ${branch.name} | You have been assigned as supervisor for branch: ${branch.name}`,
      type: "branch_updated",
      payload: { branchId: branch.id, branchName: branch.name }
    }, { io: req.app.get("io") });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Supervisor assigned to branch successfully",
      data: { branch: updatedBranch },
    });
  } catch (error) {
    return next(error);
  }
};

export const removeBranchSupervisor = async (req, res, next) => {
  try {
    const branch = await Branch.findByPk(req.params.id);

    if (!branch) {
      return next(new AppError("Branch not found", 404));
    }

    const oldValue = branch.toJSON();
    const deletedCount = await BranchUser.destroy({
      where: {
        branchId: branch.id,
        userId: req.params.userId,
        relationType: BRANCH_USER_RELATION_TYPES.SUPERVISOR,
      },
    });

    if (!deletedCount) {
      return next(new AppError("Supervisor is not assigned to this branch", 404));
    }

    if (String(branch.supervisorId) === String(req.params.userId)) {
      const replacementSupervisor = await BranchUser.findOne({
        where: {
          branchId: branch.id,
          relationType: BRANCH_USER_RELATION_TYPES.SUPERVISOR,
        },
        order: [["id", "ASC"]],
      });

      await branch.update({
        supervisorId: replacementSupervisor?.userId ?? null,
      });
    }

    const updatedBranch = await getBranchById(branch.id);
    await logActivity(req, {
      action: "deleted",
      module: "branches",
      targetType: "branch_supervisor",
      targetId: Number(req.params.userId),
      oldValue,
      newValue: updatedBranch,
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Supervisor removed from branch successfully",
      data: { branch: updatedBranch },
    });
  } catch (error) {
    return next(error);
  }
};

export const addBranchMember = async (req, res, next) => {
  try {
    const branch = await Branch.findByPk(req.params.id);

    if (!branch) {
      return next(new AppError("Branch not found", 404));
    }

    const user = await User.findOne({
      where: {
        id: req.body.userId,
        isDeleted: false,
      },
    });

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    const oldValue = {
      user: user.toJSON(),
      membership: null,
    };

    const [membership] = await BranchUser.findOrCreate({
      where: {
        branchId: branch.id,
        userId: user.id,
        relationType: BRANCH_USER_RELATION_TYPES.MEMBER,
      },
      defaults: {
        branchId: branch.id,
        userId: user.id,
        relationType: BRANCH_USER_RELATION_TYPES.MEMBER,
      },
    });

    if (String(user.branchId || "") !== String(branch.id)) {
      await user.update({ branchId: branch.id });
    }

    const updatedBranch = await getBranchWithMembersById(branch.id);

    await logActivity(req, {
      action: "assigned",
      module: "branches",
      targetType: "branch_member",
      targetId: user.id,
      oldValue,
      newValue: {
        branchId: branch.id,
        userId: user.id,
        membership,
        user,
      },
    });

    await notifyUser(user.id, {
      title: "تغيير الفرع / Branch Update",
      body: `لقد تم نقلك لفرع: ${branch.name} | You have been transferred to branch: ${branch.name}`,
      type: "branch_updated",
      payload: { branchId: branch.id, branchName: branch.name }
    }, { io: req.app.get("io") });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Member added to branch successfully",
      data: { branch: updatedBranch },
    });
  } catch (error) {
    return next(error);
  }
};

export const removeBranchMember = async (req, res, next) => {
  try {
    const branch = await Branch.findByPk(req.params.id);

    if (!branch) {
      return next(new AppError("Branch not found", 404));
    }

    const user = await User.findByPk(req.params.userId);

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    const oldValue = {
      branchId: branch.id,
      user: user.toJSON(),
    };

    if (String(user.branchId || "") !== String(branch.id)) {
      return next(new AppError("Member is not assigned to this branch", 404));
    }

    const [membership] = await BranchUser.findOrCreate({
      where: {
        branchId: branch.id,
        userId: req.params.userId,
        relationType: BRANCH_USER_RELATION_TYPES.MEMBER,
      },
      defaults: {
        branchId: branch.id,
        userId: req.params.userId,
        relationType: BRANCH_USER_RELATION_TYPES.MEMBER,
      },
    });

    await user.update({ branchId: null });

    const updatedBranch = await getBranchWithMembersById(branch.id);

    await logActivity(req, {
      action: "deleted",
      module: "branches",
      targetType: "branch_member",
      targetId: Number(req.params.userId),
      oldValue,
      newValue: {
        branchId: branch.id,
        membership,
        user,
      },
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Member removed from branch successfully",
      data: { branch: updatedBranch },
    });
  } catch (error) {
    return next(error);
  }
};

export const branchMembers = async (req, res, next) => {
  try {
    // BranchUser(member) rows are a historical log only; users.branchId is the live source of truth for current branch membership.
    const branch = await getBranchWithMembersById(req.params.id);

    if (!branch) {
      return next(new AppError("Branch not found", 404));
    }

    const members = (branch.directUsers || []).map((user) => ({
      user,
      source: "users.branchId",
    }));

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: {
        branch: {
          id: branch.id,
          name: branch.name,
          code: branch.code,
        },
        length: members.length,
        members,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const branchSupervisors = async (req, res, next) => {
  try {
    const branch = await getBranchById(req.params.id);

    if (!branch) {
      return next(new AppError("Branch not found", 404));
    }

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: {
        branch: {
          id: branch.id,
          name: branch.name,
          code: branch.code,
        },
        length: branch.supervisors?.length || 0,
        supervisors: branch.supervisors || [],
      },
    });
  } catch (error) {
    return next(error);
  }
};
