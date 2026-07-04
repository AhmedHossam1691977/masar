import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class RoutePoint extends Model {}

RoutePoint.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    routeId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "routes", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    latitude: { type: DataTypes.DECIMAL(10, 8), allowNull: false },
    longitude: { type: DataTypes.DECIMAL(11, 8), allowNull: false },
    accuracy: { type: DataTypes.DECIMAL(8, 2), allowNull: true },
    speed: { type: DataTypes.DECIMAL(8, 2), allowNull: true },
    batteryLevel: { type: DataTypes.INTEGER, allowNull: true },
    sequence: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    sequenceNo: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true, field: "sequence_no" },
    recordedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    sequelize,
    modelName: "RoutePoint",
    tableName: "route_points",
    timestamps: true,
    underscored: true,
    paranoid: false,
    indexes: [{ fields: ["route_id"] }, { fields: ["recorded_at"] }, { fields: ["sequence"] }, { fields: ["sequence_no"] }],
  }
);

export default RoutePoint;
