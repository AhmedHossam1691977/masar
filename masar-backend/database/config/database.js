import dotenv from "dotenv";
import { Sequelize } from "sequelize";

dotenv.config({ quiet: true });

export const databaseConfig = {
  database: process.env.DB_NAME || "masar",
  username: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
};

export const sequelize = new Sequelize(
  databaseConfig.database,
  databaseConfig.username,
  databaseConfig.password,
  {
    host: databaseConfig.host,
    port: databaseConfig.port,
    dialect: "mysql",
    logging: process.env.SEQUELIZE_LOGGING === "true" ? console.log : false,
    define: {
      timestamps: true,
      underscored: true,
      paranoid: false,
    },
  }
);

export default sequelize;
