import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

// Deprecated as of 2026-07-03 — Custody + VehicleHandover is now the active vehicle-possession mechanism. This model is retained read-only for historical data.
class VehicleAssignment extends Model {}

VehicleAssignment.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    vehicleId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "vehicles", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    delegateId: {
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
    returnedAt: { type: DataTypes.DATE, allowNull: true },
    startOdometer: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    endOdometer: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    handoverNotes: { type: DataTypes.TEXT, allowNull: true },
    returnNotes: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    sequelize,
    modelName: "VehicleAssignment",
    tableName: "vehicle_assignments",
    timestamps: true,
    underscored: true,
    paranoid: false,
    indexes: [{ fields: ["vehicle_id"] }, { fields: ["delegate_id"] }, { fields: ["returned_at"] }],
  }
);

export default VehicleAssignment;
