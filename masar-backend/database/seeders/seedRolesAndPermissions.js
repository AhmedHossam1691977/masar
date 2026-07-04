import { Op } from "sequelize";
import { Permission, Role, RolePermission } from "../models/index.js";

export const DEFAULT_ROLES = [
  { slug: "super_admin", name: "Super Admin", isSystem: true },
  { slug: "admin", name: "Admin", isSystem: true },
  { slug: "supervisor", name: "Supervisor", isSystem: true },
  { slug: "rep", name: "Rep", isSystem: true },
  { slug: "delegate", name: "Delegate", isSystem: true },
];

export const DEFAULT_PERMISSIONS = [
  "users.view",
  "users.manage",
  "users.create",
  "users.update",
  "users.delete",
  "organization.manage",
  "roles.manage",
  "permissions.manage",
  "branches.manage",
  "assets.view",
  "assets.manage",
  "tasks.create",
  // Reserved until task reassignment is a distinct workflow from create/update.
  "tasks.assign",
  "tasks.update",
  "tasks.view",
  "chat.send",
  "vehicles.manage",
  "vehicles.track",
  "tracking.view",
  "tracking.submit",
  "fuel.create",
  "fuel.view",
  "fuel.update",
  "fuel.delete",
  "fuel.approve",
  "supervisor_delegates.manage",
  // Reserved for a future reporting feature; no reports routes exist yet.
  "reports.view",
  "audit.view",
];

const getPermissionModule = (permissionName) => permissionName.split(".")[0];

export const seedRolesAndPermissions = async () => {
  const roles = [];

  for (const roleData of DEFAULT_ROLES) {
    const role =
      (await Role.findOne({
        where: {
          [Op.or]: [{ slug: roleData.slug }, { name: roleData.slug }, { name: roleData.name }],
        },
      })) ||
      (await Role.create({
        slug: roleData.slug,
        name: roleData.name,
        isSystem: roleData.isSystem,
        isActive: true,
      }));

    await role.update({
      slug: role.slug || roleData.slug,
      name: roleData.name,
      isSystem: roleData.isSystem,
      isActive: true,
    });

    roles.push([role]);
  }

  const superAdminRole = roles.find(([role]) => role.slug === "super_admin")?.[0];
  const adminRole = roles.find(([role]) => role.slug === "admin")?.[0];
  const supervisorRole = roles.find(([role]) => role.slug === "supervisor")?.[0];
  const repRole = roles.find(([role]) => role.slug === "rep")?.[0];
  const delegateRole = roles.find(([role]) => role.slug === "delegate")?.[0];

  const permissions = await Promise.all(
    DEFAULT_PERMISSIONS.map(async (key) => {
      const permission =
        (await Permission.findOne({
          where: {
            [Op.or]: [{ key }, { name: key }],
          },
        })) ||
        (await Permission.create({
          key,
          name: key,
          module: getPermissionModule(key),
          description: `Allows ${key}`,
          isActive: true,
        }));

      await permission.update({
        key: permission.key || key,
        name: permission.name || key,
        module: permission.module || getPermissionModule(key),
        description: permission.description || `Allows ${key}`,
        isActive: true,
      });

      return [permission];
    })
  );

  if (!superAdminRole) {
    return;
  }

  await Promise.all(
    permissions.map(([permission]) =>
      RolePermission.findOrCreate({
        where: {
          roleId: superAdminRole.id,
          permissionId: permission.id,
        },
        defaults: {
          roleId: superAdminRole.id,
          permissionId: permission.id,
        },
      })
    )
  );

  const adminPermissionKeys = new Set([
    "users.view",
    "users.manage",
    "users.create",
    "users.update",
    "users.delete",
    "organization.manage",
  ]);

  if (adminRole) {
    await Promise.all(
      permissions
        .filter(([permission]) => adminPermissionKeys.has(permission.key))
        .map(([permission]) =>
          RolePermission.findOrCreate({
            where: {
              roleId: adminRole.id,
              permissionId: permission.id,
            },
            defaults: {
              roleId: adminRole.id,
              permissionId: permission.id,
            },
          })
        )
    );
  }

  const rolePermissionKeyMap = new Map([
    [
      adminRole?.id,
      new Set([
        "assets.view",
        "assets.manage",
        "tracking.view",
        "tracking.submit",
        "fuel.update",
        "fuel.delete",
        "supervisor_delegates.manage",
      ]),
    ],
    [supervisorRole?.id, new Set(["assets.view", "assets.manage", "tracking.view", "tracking.submit", "supervisor_delegates.manage"])],
    [repRole?.id, new Set(["tracking.submit"])],
    [delegateRole?.id, new Set(["tracking.submit"])],
  ]);

  await Promise.all(
    [...rolePermissionKeyMap.entries()]
      .filter(([roleId]) => roleId)
      .flatMap(([roleId, permissionKeys]) =>
        permissions
          .filter(([permission]) => permissionKeys.has(permission.key))
          .map(([permission]) =>
            RolePermission.findOrCreate({
              where: {
                roleId,
                permissionId: permission.id,
              },
              defaults: {
                roleId,
                permissionId: permission.id,
              },
            })
          )
      )
  );
};

export default seedRolesAndPermissions;
