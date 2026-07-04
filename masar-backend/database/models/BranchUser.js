import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

// BranchUser(member) rows are a historical log only; users.branchId is the live source of truth for current branch membership.
class BranchUser extends Model {}

export const BRANCH_USER_RELATION_TYPES = {
  MEMBER: "member",
  SUPERVISOR: "supervisor",
};

BranchUser.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    branchId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "branches", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    relationType: {
      type: DataTypes.ENUM(BRANCH_USER_RELATION_TYPES.MEMBER, BRANCH_USER_RELATION_TYPES.SUPERVISOR),
      allowNull: false,
      defaultValue: BRANCH_USER_RELATION_TYPES.MEMBER,
      field: "relation_type",
    },
  },
  {
    sequelize,
    modelName: "BranchUser",
    tableName: "branch_users",
    timestamps: true,
    underscored: true,
    paranoid: false,
    indexes: [
      { unique: true, fields: ["branch_id", "user_id", "relation_type"] },
      { fields: ["relation_type"] },
    ],
  }
);

export default BranchUser;
