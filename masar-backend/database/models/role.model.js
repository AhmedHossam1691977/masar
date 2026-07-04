import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class Role extends Model {}

Role.init(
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
        len: [1, 100],
      },
    },

    slug: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
      validate: {
        len: [1, 50],
      },
    },

    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      field: "isActive",
    },

    isSystem: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      field: "is_system",
    },
  },
  {
    sequelize,
    modelName: "Role",
    tableName: "roles",
    timestamps: true,
    underscored: true,
    paranoid: false,
    createdAt: "createdAt",
    updatedAt: "updatedAt",
    indexes: [{ fields: ["isActive"] }],
  }
);

export default Role;
