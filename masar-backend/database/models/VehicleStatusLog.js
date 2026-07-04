import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class VehicleStatusLog extends Model {}

VehicleStatusLog.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    vehicleId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "vehicles", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    status: {
      type: DataTypes.ENUM("available", "in_use", "maintenance", "out_of_service"),
      allowNull: false,
    },
    odometerReading: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    reportedBy: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    notes: { type: DataTypes.TEXT, allowNull: true },
    recordedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    sequelize,
    modelName: "VehicleStatusLog",
    tableName: "vehicle_status_logs",
    timestamps: true,
    createdAt: "recordedAt",
    updatedAt: false,
    underscored: true,
    paranoid: false,
    indexes: [{ fields: ["vehicle_id"] }, { fields: ["reported_by"] }, { fields: ["recorded_at"] }],
  }
);

export default VehicleStatusLog;
