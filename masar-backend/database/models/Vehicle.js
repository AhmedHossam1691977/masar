import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class Vehicle extends Model {}

Vehicle.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    plateNumber: { type: DataTypes.STRING, allowNull: false, unique: true },
    brand: { type: DataTypes.STRING, allowNull: true },
    model: { type: DataTypes.STRING, allowNull: true },
    year: { type: DataTypes.INTEGER, allowNull: true },
    color: { type: DataTypes.STRING, allowNull: true },
    branchId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: "branches", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    status: {
      type: DataTypes.ENUM("available", "assigned", "in_use", "maintenance", "inactive", "out_of_service"),
      defaultValue: "available",
    },
    currentOdometer: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    notes: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    sequelize,
    modelName: "Vehicle",
    tableName: "vehicles",
    timestamps: true,
    underscored: true,
    paranoid: false,
    indexes: [{ fields: ["plate_number"] }, { fields: ["branch_id"] }, { fields: ["status"] }],
  }
);

export default Vehicle;
