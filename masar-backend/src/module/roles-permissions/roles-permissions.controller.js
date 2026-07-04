import { sequelize } from "../../../database/config/database.js";
import { Permission, Role, RolePermission, User } from "../../../database/models/index.js";
import { logActivity } from "../../services/audit.service.js";
import { ApiFeatures } from "../../utils/apiFeatures.js";
import { AppError } from "../../utils/appError.js";

export const allRoles = async (req, res, next) => {
  try {
    const apiFeatures = new ApiFeatures(req.query, Role)
      .fields()
      .search(["name", "slug", "description"])
      .filter()
      .sort()
      .pagination();

    if (!apiFeatures.queryOptions.order.length) {
      apiFeatures.queryOptions.order = [["id", "ASC"]];
    }

    const { count, rows: roles } = await Role.findAndCountAll({
      ...apiFeatures.getOptions(),
    });

    return res.status(200).json({
      meta: {
        status: 200,
        success: true,
        ...apiFeatures.getPaginationMeta(count),
      },
      data: {
        length: roles.length,
        roles,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const allPermissions = async (req, res, next) => {
  try {
    const apiFeatures = new ApiFeatures(req.query, Permission)
      .fields()
      .search(["name", "key", "description", "module"])
      .filter()
      .sort()
      .pagination();

    if (!apiFeatures.queryOptions.order.length) {
      apiFeatures.queryOptions.order = [["id", "ASC"]];
    }

    const { count, rows: permissions } = await Permission.findAndCountAll({
      ...apiFeatures.getOptions(),
    });

    return res.status(200).json({
      meta: {
        status: 200,
        success: true,
        ...apiFeatures.getPaginationMeta(count),
      },
      data: {
        length: permissions.length,
        permissions,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const normalizeNullableText = (value) => (value === "" ? null : value);

export const oneRole = async (req, res, next) => {
  try {
    const role = await Role.findByPk(req.params.id, {
      include: [
        {
          model: Permission,
          as: "permissions",
          through: { attributes: [] },
          required: false,
        },
      ],
    });

    if (!role) {
      return next(new AppError("Role not found", 404));
    }

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: {
        role,
        permissions: role.permissions || [],
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const createRole = async (req, res, next) => {
  try {
    const slug = req.body.slug.trim();
    const existingRole = await Role.findOne({ where: { slug } });

    if (existingRole) {
      return next(new AppError("Role slug already exists", 409));
    }

    const role = await Role.create({
      name: req.body.name,
      slug,
      description: normalizeNullableText(req.body.description),
      isSystem: false,
      isActive: true,
    });

    await logActivity(req, {
      action: "created",
      module: "roles-permissions",
      targetType: "role",
      targetId: role.id,
      newValue: role,
    });

    return res.status(201).json({
      meta: { status: 201, success: true },
      message: "Role created successfully",
      data: { role },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateRole = async (req, res, next) => {
  try {
    const role = await Role.findByPk(req.params.id);

    if (!role) {
      return next(new AppError("Role not found", 404));
    }

    const oldValue = role.toJSON();
    await role.update({
      ...(req.body.name !== undefined && { name: req.body.name }),
      ...(req.body.description !== undefined && { description: normalizeNullableText(req.body.description) }),
      ...(req.body.isActive !== undefined && { isActive: req.body.isActive }),
    });

    await logActivity(req, {
      action: "updated",
      module: "roles-permissions",
      targetType: "role",
      targetId: role.id,
      oldValue,
      newValue: role,
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Role updated successfully",
      data: { role },
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteRole = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const role = await Role.findByPk(req.params.id, { transaction });

    if (!role) {
      await transaction.rollback();
      return next(new AppError("Role not found", 404));
    }

    if (role.isSystem) {
      await transaction.rollback();
      return next(new AppError("System roles cannot be deleted", 403));
    }

    const assignedUsersCount = await User.count({
      where: { roleId: role.id },
      transaction,
    });

    if (assignedUsersCount > 0) {
      await transaction.rollback();
      return next(new AppError("Role cannot be deleted while users are assigned to it", 409));
    }

    const oldValue = role.toJSON();
    await role.destroy({ transaction });

    await logActivity(
      req,
      {
        action: "deleted",
        module: "roles-permissions",
        targetType: "role",
        targetId: role.id,
        oldValue,
        newValue: null,
      },
      { transaction }
    );

    await transaction.commit();

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Role deleted successfully",
      data: null,
    });
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
};

export const rolePermissions = async (req, res, next) => {
  try {
    const role = await Role.findByPk(req.params.id, {
      include: [
        {
          model: Permission,
          as: "permissions",
          through: { attributes: [] },
        },
      ],
    });

    if (!role) {
      return next(new AppError("Role not found", 404));
    }

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: {
        role,
        permissions: role.permissions || [],
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const replaceRolePermissions = async (req, res, next) => {
  const transaction = await sequelize.transaction();

  try {
    const role = await Role.findByPk(req.params.id, { transaction });

    if (!role) {
      await transaction.rollback();
      return next(new AppError("Role not found", 404));
    }

    const existingPermissionIds = (
      await RolePermission.findAll({
        where: { roleId: role.id },
        attributes: ["permissionId"],
        transaction,
      })
    ).map((rolePermission) => rolePermission.permissionId);

    const uniquePermissionIds = [...new Set(req.body.permissionIds)];

    if (uniquePermissionIds.length > 0) {
      const permissionsCount = await Permission.count({
        where: {
          id: uniquePermissionIds,
        },
        transaction,
      });

      if (permissionsCount !== uniquePermissionIds.length) {
        await transaction.rollback();
        return next(new AppError("One or more permission ids are invalid", 400));
      }
    }

    await RolePermission.destroy({
      where: {
        roleId: role.id,
      },
      transaction,
    });

    if (uniquePermissionIds.length > 0) {
      await RolePermission.bulkCreate(
        uniquePermissionIds.map((permissionId) => ({
          roleId: role.id,
          permissionId,
        })),
        { transaction }
      );
    }

    await logActivity(
      req,
      {
        action: "replaced",
        module: "roles-permissions",
        targetType: "role",
        targetId: role.id,
        oldValue: {
          roleId: role.id,
          permissionIds: existingPermissionIds,
        },
        newValue: {
          roleId: role.id,
          permissionIds: uniquePermissionIds,
        },
      },
      { transaction }
    );

    await transaction.commit();

    const updatedRole = await Role.findByPk(role.id, {
      include: [
        {
          model: Permission,
          as: "permissions",
          through: { attributes: [] },
        },
      ],
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Role permissions updated successfully",
      data: {
        role: updatedRole,
        permissions: updatedRole?.permissions || [],
      },
    });
  } catch (error) {
    await transaction.rollback();
    return next(error);
  }
};
