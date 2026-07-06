import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class DeliveryOrder extends Model {}

DeliveryOrder.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    keetaOrderId: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      field: "keeta_order_id",
      validate: { notEmpty: true },
    },
    delegateId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: "delegate_id",
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    status: {
      type: DataTypes.ENUM("pending", "accepted", "in_progress", "delivered", "cancelled"),
      allowNull: false,
      defaultValue: "pending",
    },
    pickupAddress: { type: DataTypes.STRING, allowNull: false, field: "pickup_address" },
    pickupLat: { type: DataTypes.DECIMAL(10, 8), allowNull: false, field: "pickup_lat" },
    pickupLng: { type: DataTypes.DECIMAL(11, 8), allowNull: false, field: "pickup_lng" },
    dropoffAddress: { type: DataTypes.STRING, allowNull: false, field: "dropoff_address" },
    dropoffLat: { type: DataTypes.DECIMAL(10, 8), allowNull: false, field: "dropoff_lat" },
    dropoffLng: { type: DataTypes.DECIMAL(11, 8), allowNull: false, field: "dropoff_lng" },
    assignedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, field: "assigned_at" },
    pickedUpAt: { type: DataTypes.DATE, allowNull: true, field: "picked_up_at" },
    deliveredAt: { type: DataTypes.DATE, allowNull: true, field: "delivered_at" },
    customerName: { type: DataTypes.STRING, allowNull: true, field: "customer_name" },
    customerPhone: { type: DataTypes.STRING, allowNull: true, field: "customer_phone" },
    notes: { type: DataTypes.TEXT, allowNull: true },
    sourcePayload: { type: DataTypes.JSON, allowNull: true, field: "source_payload" },
  },
  {
    sequelize,
    modelName: "DeliveryOrder",
    tableName: "delivery_orders",
    timestamps: true,
    underscored: true,
    paranoid: false,
    indexes: [
      { unique: true, fields: ["keeta_order_id"] },
      { fields: ["delegate_id"] },
      { fields: ["status"] },
      { fields: ["assigned_at"] },
      { fields: ["delivered_at"] },
    ],
  }
);

export default DeliveryOrder;
