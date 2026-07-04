import bcrypt from "bcrypt";
import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class User extends Model {}

User.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },

    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [1, 255],
      },
    },

    email: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
      validate: {
        isEmail: true,
      },
    },

    password: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    phone: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
    },

    nationalId: {
      type: DataTypes.STRING,
      allowNull: true,
      field: "national_id",
    },

    profileImage: {
      type: DataTypes.STRING,
      allowNull: true,
      field: "profile_image",
    },

    roleId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "role_id",
      references: {
        model: "roles",
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },

    branchId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "branch_id",
      references: {
        model: "branches",
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },

    status: {
      type: DataTypes.ENUM("active", "inactive", "suspended"),
      allowNull: false,
      defaultValue: "active",
    },

    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: "is_active",
    },

    isBlocked: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: "is_blocked",
    },

    isDeleted: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: "is_deleted",
    },

    resetCode: {
      type: DataTypes.STRING,
      allowNull: true,
      field: "reset_code",
    },

    passwordResetTokenExpire: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "password_reset_token_expire",
    },

    passwordChangedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "password_changed_at",
    },

    lastLoginAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: "last_login_at",
    },

    tokenVersion: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      field: "token_version",
    },

    forceResetPassword: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: "force_reset_password",
    },
  },
  {
    sequelize,
    modelName: "User",
    tableName: "users",
    timestamps: true,
    underscored: true,
    paranoid: false,
    indexes: [
      { fields: ["email"] },
      { fields: ["phone"] },
      { fields: ["role_id"] },
      { fields: ["branch_id"] },
      { fields: ["status"] },
      { fields: ["is_active"] },
      { fields: ["is_blocked"] },
      { fields: ["is_deleted"] },
      { fields: ["password_reset_token_expire"] },
      { fields: ["token_version"] },
    ],
    hooks: {
      beforeCreate: async (user) => {
        if (user.password) {
          user.password = await bcrypt.hash(user.password, 8);
        }
      },
      beforeUpdate: async (user) => {
        if (user.changed("password")) {
          user.password = await bcrypt.hash(user.password, 8);
          user.passwordChangedAt = new Date();
        }
      },
    },
  }
);

export default User;
