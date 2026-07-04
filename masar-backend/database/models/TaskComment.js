import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class TaskComment extends Model {}

TaskComment.init(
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
    comment: { type: DataTypes.TEXT, allowNull: false },
    attachment: { type: DataTypes.STRING, allowNull: true },
  },
  {
    sequelize,
    modelName: "TaskComment",
    tableName: "task_comments",
    timestamps: true,
    updatedAt: false,
    underscored: true,
    paranoid: false,
    indexes: [{ fields: ["task_id"] }, { fields: ["user_id"] }],
  }
);

export default TaskComment;
