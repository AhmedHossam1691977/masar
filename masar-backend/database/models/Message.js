import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class Message extends Model {}

Message.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    branchId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: "branches", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    senderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    receiverId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    body: { type: DataTypes.TEXT, allowNull: true },
    attachment: { type: DataTypes.STRING, allowNull: true },
    isRead: { type: DataTypes.BOOLEAN, defaultValue: false },
    sentAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    sequelize,
    modelName: "Message",
    tableName: "messages",
    timestamps: true,
    createdAt: "sentAt",
    updatedAt: false,
    underscored: true,
    paranoid: false,
    indexes: [
      { fields: ["branch_id"] },
      { fields: ["sender_id"] },
      { fields: ["receiver_id"] },
      { fields: ["is_read"] },
      { fields: ["sent_at"] },
    ],
  }
);

export default Message;
