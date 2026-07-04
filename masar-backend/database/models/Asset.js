import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class Asset extends Model {}

Asset.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING, allowNull: false },
    type: { type: DataTypes.STRING, allowNull: false, defaultValue: "other" },
    serialNumber: { type: DataTypes.STRING, allowNull: true, unique: true },
    branchId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: "branches", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    value: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    status: { type: DataTypes.ENUM("available", "assigned", "in_use", "returned", "maintenance", "lost", "damaged"), defaultValue: "available" },
    notes: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    sequelize,
    modelName: "Asset",
    tableName: "assets",
    timestamps: true,
    underscored: true,
    paranoid: false,
    indexes: [{ fields: ["type"] }, { fields: ["branch_id"] }, { fields: ["status"] }, { fields: ["serial_number"] }],
  }
);

export default Asset;
