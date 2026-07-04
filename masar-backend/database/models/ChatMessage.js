import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class ChatMessage extends Model {}

ChatMessage.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    chatId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "chats", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    senderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    message: { type: DataTypes.TEXT, allowNull: false },
    attachmentUrl: { type: DataTypes.STRING, allowNull: true },
    readAt: { type: DataTypes.DATE, allowNull: true },
  },
  {
    sequelize,
    modelName: "ChatMessage",
    tableName: "chat_messages",
    timestamps: true,
    underscored: true,
    paranoid: false,
    indexes: [{ fields: ["chat_id"] }, { fields: ["sender_id"] }, { fields: ["read_at"] }],
  }
);

export default ChatMessage;
