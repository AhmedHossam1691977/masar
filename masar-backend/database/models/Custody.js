import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class Custody extends Model {}

Custody.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    custodianId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    itemType: { type: DataTypes.ENUM("vehicle", "asset"), allowNull: false },
    itemId: { type: DataTypes.INTEGER, allowNull: false },
    assignedBy: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    assignedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    returnedAt: { type: DataTypes.DATE, allowNull: true },
    handoverOdometer: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    handoverFuelLevel: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
    receiverNotes: { type: DataTypes.TEXT, allowNull: true },
    hasReceiverIssue: { type: DataTypes.BOOLEAN, defaultValue: false },
    conditionOnAssign: { type: DataTypes.TEXT, allowNull: true },
    conditionOnReturn: { type: DataTypes.TEXT, allowNull: true },
    notes: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    sequelize,
    modelName: "Custody",
    tableName: "custodies",
    timestamps: true,
    createdAt: "assignedAt",
    updatedAt: false,
    underscored: true,
    paranoid: false,
    indexes: [
      { fields: ["custodian_id"] },
      { fields: ["assigned_by"] },
      { fields: ["item_type", "item_id"] },
      { fields: ["returned_at"] },
      { fields: ["has_receiver_issue"] },
    ],
  }
);

export default Custody;
