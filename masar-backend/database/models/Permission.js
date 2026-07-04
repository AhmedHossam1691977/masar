import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class Permission extends Model {}

Permission.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: { notEmpty: true, len: [1, 150] },
    },
    key: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
      field: "key",
      validate: { len: [1, 100] },
    },
    description: { type: DataTypes.STRING, allowNull: true },
    module: { type: DataTypes.STRING, allowNull: true },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  },
  {
    sequelize,
    modelName: "Permission",
    tableName: "permissions",
    timestamps: true,
    underscored: true,
    paranoid: false,
    indexes: [{ fields: ["module"] }, { fields: ["is_active"] }],
  }
);

export default Permission;
