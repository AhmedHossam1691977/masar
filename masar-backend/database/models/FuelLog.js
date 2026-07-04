import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class FuelLog extends Model {}

FuelLog.init(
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
      allowNull: true,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    liters: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    pricePerLiter: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    totalCost: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    stationName: { type: DataTypes.STRING, allowNull: true },
    receiptImageUrl: { type: DataTypes.STRING, allowNull: true },
    receiptImage: { type: DataTypes.STRING, allowNull: true },
    odometer: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    odometerReading: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    approvedBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    approvalStatus: {
      type: DataTypes.ENUM("pending", "approved", "rejected"),
      allowNull: false,
      defaultValue: "pending",
    },
    approvedAt: { type: DataTypes.DATE, allowNull: true },
    rejectionReason: { type: DataTypes.TEXT, allowNull: true },
    fueledAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    recordedAt: { type: DataTypes.DATE, allowNull: true },
  },
  {
    sequelize,
    modelName: "FuelLog",
    tableName: "fuel_logs",
    timestamps: true,
    underscored: true,
    paranoid: false,
    indexes: [
      { fields: ["vehicle_id"] },
      { fields: ["delegate_id"] },
      { fields: ["user_id"] },
      { fields: ["approved_by"] },
      { fields: ["approval_status"] },
      { fields: ["approved_at"] },
      { fields: ["fueled_at"] },
      { fields: ["recorded_at"] },
    ],
  }
);

export default FuelLog;
