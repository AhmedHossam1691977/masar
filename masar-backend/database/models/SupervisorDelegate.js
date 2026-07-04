import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class SupervisorDelegate extends Model {}

SupervisorDelegate.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    supervisorId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    delegateId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  },
  {
    sequelize,
    modelName: "SupervisorDelegate",
    tableName: "supervisor_delegates",
    timestamps: true,
    underscored: true,
    paranoid: false,
    indexes: [{ unique: true, fields: ["supervisor_id", "delegate_id"] }],
  }
);

export default SupervisorDelegate;
