import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class VehicleHandover extends Model {}

VehicleHandover.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    vehicleId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "vehicles", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    custodyId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: "custodies", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    handedOverById: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    custodianId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    handedOverAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    odometerReading: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    fuelLevel: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
    receiverNotes: { type: DataTypes.TEXT, allowNull: true },
    hasIssue: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    status: {
      type: DataTypes.ENUM("pending", "approved", "rejected"),
      allowNull: false,
      defaultValue: "approved",
    },
    handoverImage: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: "VehicleHandover",
    tableName: "vehicle_handovers",
    timestamps: true,
    underscored: true,
    paranoid: false,
    indexes: [
      { fields: ["vehicle_id", "handed_over_at"] },
      { fields: ["custody_id"] },
      { fields: ["handed_over_by_id"] },
      { fields: ["custodian_id"] },
      { fields: ["has_issue"] },
    ],
  }
);

export default VehicleHandover;
