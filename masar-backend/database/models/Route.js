import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class Route extends Model {}

Route.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    delegateId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    vehicleId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: "vehicles", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    taskId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: "tasks", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    startedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    startTime: { type: DataTypes.DATE, allowNull: true, field: "start_time" },
    endedAt: { type: DataTypes.DATE, allowNull: true },
    endTime: { type: DataTypes.DATE, allowNull: true, field: "end_time" },
    startLat: { type: DataTypes.DECIMAL(10, 7), allowNull: true },
    startLng: { type: DataTypes.DECIMAL(10, 7), allowNull: true },
    endLat: { type: DataTypes.DECIMAL(10, 7), allowNull: true },
    endLng: { type: DataTypes.DECIMAL(10, 7), allowNull: true },
    distanceKm: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    totalDistanceKm: { type: DataTypes.DECIMAL(8, 2), allowNull: true },
    status: { type: DataTypes.ENUM("active", "in_progress", "completed", "cancelled"), defaultValue: "active" },
  },
  {
    sequelize,
    modelName: "Route",
    tableName: "routes",
    timestamps: true,
    underscored: true,
    paranoid: false,
    indexes: [{ fields: ["delegate_id"] }, { fields: ["user_id"] }, { fields: ["vehicle_id"] }, { fields: ["task_id"] }, { fields: ["status"] }],
  }
);

export default Route;
