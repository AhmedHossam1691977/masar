import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class AssetAssignment extends Model {}

AssetAssignment.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    assetId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "assets", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    assignedById: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    assignedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    receivedAt: { type: DataTypes.DATE, allowNull: true },
    returnedAt: { type: DataTypes.DATE, allowNull: true },
    handoverNotes: { type: DataTypes.TEXT, allowNull: true },
    returnNotes: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    sequelize,
    modelName: "AssetAssignment",
    tableName: "asset_assignments",
    timestamps: true,
    underscored: true,
    paranoid: false,
    indexes: [{ fields: ["asset_id"] }, { fields: ["user_id"] }, { fields: ["returned_at"] }],
  }
);

export default AssetAssignment;
