import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class DelegateLocation extends Model {}

DelegateLocation.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    delegateId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    latitude: { type: DataTypes.DECIMAL(10, 8), allowNull: false },
    longitude: { type: DataTypes.DECIMAL(11, 8), allowNull: false },
    accuracy: { type: DataTypes.DECIMAL(8, 2), allowNull: true },
    speed: { type: DataTypes.DECIMAL(8, 2), allowNull: true },
    batteryLevel: { type: DataTypes.INTEGER, allowNull: true },
    recordedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    sequelize,
    modelName: "DelegateLocation",
    tableName: "delegate_locations",
    timestamps: true,
    underscored: true,
    paranoid: false,
    indexes: [{ fields: ["delegate_id"] }, { fields: ["recorded_at"] }, { fields: ["delegate_id", "recorded_at"] }],
  }
);

export default DelegateLocation;
