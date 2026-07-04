import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class ActivityLog extends Model {}

ActivityLog.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    action: { type: DataTypes.STRING, allowNull: false },
    module: { type: DataTypes.STRING, allowNull: false },
    targetType: { type: DataTypes.STRING, allowNull: true },
    targetId: { type: DataTypes.INTEGER, allowNull: true },
    oldValue: { type: DataTypes.JSON, allowNull: true },
    newValue: { type: DataTypes.JSON, allowNull: true },
    ipAddress: { type: DataTypes.STRING, allowNull: true },
  },
  {
    sequelize,
    modelName: "ActivityLog",
    tableName: "activity_logs",
    timestamps: true,
    updatedAt: false,
    underscored: true,
    paranoid: false,
    indexes: [{ fields: ["user_id"] }, { fields: ["action"] }, { fields: ["module"] }, { fields: ["target_type", "target_id"] }],
  }
);

export default ActivityLog;
