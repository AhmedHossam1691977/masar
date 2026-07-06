import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class OrderStatusLog extends Model {}

OrderStatusLog.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "order_id",
      references: { model: "delivery_orders", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "user_id",
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    status: {
      type: DataTypes.ENUM("pending", "accepted", "in_progress", "delivered", "cancelled"),
      allowNull: false,
    },
    note: { type: DataTypes.TEXT, allowNull: true },
    metadata: { type: DataTypes.JSON, allowNull: true },
  },
  {
    sequelize,
    modelName: "OrderStatusLog",
    tableName: "order_status_logs",
    timestamps: true,
    underscored: true,
    paranoid: false,
    indexes: [{ fields: ["order_id"] }, { fields: ["user_id"] }, { fields: ["status"] }],
  }
);

export default OrderStatusLog;
