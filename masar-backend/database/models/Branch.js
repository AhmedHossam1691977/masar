import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class Branch extends Model {}

Branch.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING, allowNull: false, validate: { notEmpty: true } },
    code: { type: DataTypes.STRING, allowNull: true, unique: true },
    address: { type: DataTypes.STRING, allowNull: true },
    phone: { type: DataTypes.STRING, allowNull: true },
    email: { type: DataTypes.STRING, allowNull: true, validate: { isEmail: true } },
    managerName: { type: DataTypes.STRING, allowNull: true, field: "manager_name" },
    notes: { type: DataTypes.TEXT, allowNull: true },
    latitude: { type: DataTypes.DECIMAL(10, 8), allowNull: true },
    longitude: { type: DataTypes.DECIMAL(11, 8), allowNull: true },
    organizationId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "organization_id",
      references: {
        model: "organizations",
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    supervisorId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    status: { type: DataTypes.ENUM("active", "inactive"), defaultValue: "active" },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  },
  {
    sequelize,
    modelName: "Branch",
    tableName: "branches",
    timestamps: true,
    underscored: true,
    paranoid: false,
    indexes: [
      { fields: ["name"] },
      { fields: ["code"], unique: true },
      { fields: ["organization_id"] },
      { fields: ["supervisor_id"] },
      { fields: ["status"] },
      { fields: ["is_active"] },
    ],
  }
);

export default Branch;
