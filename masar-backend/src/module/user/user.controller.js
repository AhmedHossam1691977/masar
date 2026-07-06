import { Op } from "sequelize";
import { Branch, Custody, Organization, Role, User, Vehicle } from "../../../database/models/index.js";
import { notifyUser } from "../../services/notification.service.js";
import { logActivity } from "../../services/audit.service.js";
import { sendEmail } from "../../services/email/sendEmail.js";
import { generateResetCode, getPasswordResetExpiryDate } from "../../utils/passwordReset.js";
import { AppError } from "../../utils/appError.js";
import { ApiFeatures } from "../../utils/apiFeatures.js";

const USER_SAFE_ATTRIBUTES = {
  exclude: ["password", "resetCode", "passwordResetTokenExpire"],
};

const userInclude = [
  { model: Role, as: "roleDetails", required: false },
  { model: Branch, as: "directBranch", required: false },
];

const normalizeUploadPath = (filePath) => filePath.replaceAll("\\", "/");

const normalizeNullableText = (value) => (value === "" ? null : value);

const sanitizeUserValue = (user) => {
  const value = user?.toJSON ? user.toJSON() : { ...(user || {}) };

  delete value.password;
  delete value.resetCode;
  delete value.passwordResetTokenExpire;

  return value;
};

const buildUserPayload = (body) => ({
  ...body,
  email: normalizeNullableText(body.email),
  phone: normalizeNullableText(body.phone),
  nationalId: normalizeNullableText(body.nationalId),
});

export const addUser = async (req, res, next) => {
  try {
    const payload = buildUserPayload(req.body);
    payload.resetCode = payload.resetCode || generateResetCode(payload.name);
    payload.passwordResetTokenExpire = getPasswordResetExpiryDate();

    const user = await User.create(payload);

    if (user.email) {
      try {
        const resetUrl = `${req.protocol}://${req.get("host")}/reset-password?code=${user.resetCode}`;
        await sendEmail({
          email: user.email,
          subject: "Welcome to Masar",
          message: `
            <p>Welcome ${user.name}</p>
            <p>You can reset your password using this link:</p>
            <a href="${resetUrl}">${resetUrl}</a>
          `,
        });
      } catch (error) {
        console.warn("Failed to send welcome email:", error.message || error);
      }
    }

    const safeUser = await User.findByPk(user.id, {
      attributes: USER_SAFE_ATTRIBUTES,
      include: userInclude,
    });
    await logActivity(req, {
      action: "created",
      module: "users",
      targetType: "user",
      targetId: user.id,
      newValue: safeUser,
    });

    return res.status(201).json({
      meta: { status: 201, success: true },
      message: "User added successfully",
      data: { user: safeUser },
    });
  } catch (error) {
    return next(error);
  }
};

export const allUsers = async (req, res, next) => {
  try {
    const apiFeatures = new ApiFeatures(req.query, User)
      .fields()
      .search(["name", "email", "phone", "nationalId", "status"])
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

    if (req.query.role) {
      const targetRole = await Role.findOne({
        where: {
          [Op.or]: [
            { name: req.query.role },
            { slug: req.query.role }
          ]
        }
      });
      if (targetRole) {
        apiFeatures.queryOptions.where.roleId = targetRole.id;
      } else {
        apiFeatures.queryOptions.where.roleId = -1;
      }
    }

    if (String(req.query.includeDeleted || "false") !== "true") {
      apiFeatures.queryOptions.where.isDeleted = false;
    }

    const options = {
      ...apiFeatures.getOptions(),
      include: userInclude,
    };

    const { count, rows: users } = await User.findAndCountAll(options);

    return res.status(200).json({
      meta: {
        status: 200,
        success: true,
        ...apiFeatures.getPaginationMeta(count),
      },
      data: {
        length: users.length,
        users,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const oneUser = async (req, res, next) => {
  try {
    const where = { id: req.params.id };

    if (String(req.query.includeDeleted || "false") !== "true") {
      where.isDeleted = false;
    }

    const user = await User.findOne({
      where,
      attributes: USER_SAFE_ATTRIBUTES,
      include: userInclude,
    });

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    const activeCustody = await Custody.findOne({
      where: {
        custodianId: user.id,
        itemType: "vehicle",
        returnedAt: null,
      }
    });

    let activeVehicle = null;
    if (activeCustody) {
      activeVehicle = await Vehicle.findByPk(activeCustody.itemId);
    }

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: {
        user: {
          ...user.toJSON(),
          activeVehicle
        }
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    const user = await User.findOne({
      where: {
        id: req.params.id,
        isDeleted: false,
      },
    });

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    const oldValue = sanitizeUserValue(user);
    const oldBranchId = user.branchId;

    await user.update(buildUserPayload(req.body));

    const newBranchId = user.branchId;

    if (oldBranchId !== newBranchId && newBranchId !== null && newBranchId !== undefined) {
      const branch = await Branch.findByPk(newBranchId);
      const branchName = branch ? branch.name : `ID #${newBranchId}`;
      await notifyUser(user.id, {
        title: "تغيير الفرع / Branch Update",
        body: `لقد تم نقل عملك إلى فرع: ${branchName} | You have been transferred to: ${branchName}`,
        type: "branch_updated",
        payload: { branchId: newBranchId, branchName }
      }, { io: req.app.get("io") });
    }

    const safeUser = await User.findByPk(user.id, {
      attributes: USER_SAFE_ATTRIBUTES,
      include: userInclude,
    });
    await logActivity(req, {
      action: "updated",
      module: "users",
      targetType: "user",
      targetId: user.id,
      oldValue,
      newValue: safeUser,
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "User updated successfully",
      data: { user: safeUser },
    });
  } catch (error) {
    return next(error);
  }
};

export const softDeleteUser = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    const oldValue = sanitizeUserValue(user);
    await user.update({
      isDeleted: true,
      isActive: false,
      status: "inactive",
    });
    await logActivity(req, {
      action: "deleted",
      module: "users",
      targetType: "user",
      targetId: user.id,
      oldValue,
      newValue: sanitizeUserValue(user),
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "User soft deleted successfully",
    });
  } catch (error) {
    return next(error);
  }
};

export const hardDeleteUser = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    const oldValue = sanitizeUserValue(user);
    await user.destroy();
    await logActivity(req, {
      action: "deleted",
      module: "users",
      targetType: "user",
      targetId: user.id,
      oldValue,
      newValue: null,
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "User hard deleted successfully",
    });
  } catch (error) {
    return next(error);
  }
};

export const uploadUserImage = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    if (!req.file) {
      return next(new AppError("User image is required", 400));
    }

    user.profileImage = normalizeUploadPath(req.file.path);
    await user.save();

    const safeUser = await User.findByPk(user.id, {
      attributes: USER_SAFE_ATTRIBUTES,
      include: userInclude,
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "User image uploaded successfully",
      data: { user: safeUser },
    });
  } catch (error) {
    return next(error);
  }
};

export const supervisedBranches = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: ["id", "name", "email", "phone", "profileImage"],
      include: [
        {
          model: Branch,
          as: "supervisedBranches",
          required: false,
          through: { attributes: ["relationType"] },
          include: [{ model: Organization, as: "organization", required: false }],
        },
      ],
    });

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          profileImage: user.profileImage,
        },
        length: user.supervisedBranches?.length || 0,
        branches: user.supervisedBranches || [],
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const userBranches = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: ["id", "name", "email", "phone", "profileImage", "branchId"],
      include: [
        {
          model: Branch,
          as: "directBranch",
          required: false,
          include: [{ model: Organization, as: "organization", required: false }],
        },
      ],
    });

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    const branches = user.directBranch
      ? [
          {
            branch: user.directBranch,
            source: "users.branchId",
          },
        ]
      : [];

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          profileImage: user.profileImage,
          branchId: user.branchId,
        },
        primaryBranch: user.directBranch,
        length: branches.length,
        branches,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteUser = softDeleteUser;
