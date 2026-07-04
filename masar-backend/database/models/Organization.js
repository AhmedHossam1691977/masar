import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database.js";

class Organization extends Model {}

Organization.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },

    sectionName: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "\u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0645\u0624\u0633\u0633\u0629",
      field: "section_name",
    },

    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [1, 255],
      },
    },

    taxNumber: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
      field: "tax_number",
    },

    commercialRegister: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
      field: "commercial_register",
    },

    status: {
      type: DataTypes.ENUM("active", "inactive"),
      allowNull: false,
      defaultValue: "active",
    },
  },
  {
    sequelize,
    modelName: "Organization",
    tableName: "organizations",
    timestamps: true,
    underscored: true,
    paranoid: false,
    indexes: [
      { fields: ["name"] },
      { fields: ["tax_number"] },
      { fields: ["commercial_register"] },
      { fields: ["status"] },
    ],
  }
);

export default Organization;
