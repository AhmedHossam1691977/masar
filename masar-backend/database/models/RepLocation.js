import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class RepLocation extends Model {}

RepLocation.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    latitude: { type: DataTypes.DECIMAL(10, 7), allowNull: false },
    longitude: { type: DataTypes.DECIMAL(10, 7), allowNull: false },
    accuracy: { type: DataTypes.DECIMAL(6, 2), allowNull: true },
    speed: { type: DataTypes.DECIMAL(6, 2), allowNull: true },
    recordedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    sequelize,
    modelName: "RepLocation",
    tableName: "rep_locations",
    timestamps: true,
    createdAt: "recordedAt",
    updatedAt: false,
    underscored: true,
    paranoid: false,
    indexes: [{ fields: ["user_id", "recorded_at"] }],
  }
);

export default RepLocation;
