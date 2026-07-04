import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class VehicleCheck extends Model {}

VehicleCheck.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    vehicleId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "vehicles", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    checkedById: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    odometer: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    fuelLevel: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
    condition: { type: DataTypes.ENUM("good", "needs_maintenance", "damaged"), defaultValue: "good" },
    notes: { type: DataTypes.TEXT, allowNull: true },
    checkedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    sequelize,
    modelName: "VehicleCheck",
    tableName: "vehicle_checks",
    timestamps: true,
    underscored: true,
    paranoid: false,
    indexes: [{ fields: ["vehicle_id"] }, { fields: ["checked_by_id"] }, { fields: ["checked_at"] }],
  }
);

export default VehicleCheck;
