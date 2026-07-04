import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class TaskUpdate extends Model {}

TaskUpdate.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    taskId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "tasks", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    status: { type: DataTypes.ENUM("pending", "in_progress", "done", "cancelled"), allowNull: true },
    note: { type: DataTypes.TEXT, allowNull: true },
    attachmentUrl: { type: DataTypes.STRING, allowNull: true },
  },
  {
    sequelize,
    modelName: "TaskUpdate",
    tableName: "task_updates",
    timestamps: true,
    underscored: true,
    paranoid: false,
    indexes: [{ fields: ["task_id"] }, { fields: ["user_id"] }],
  }
);

export default TaskUpdate;
