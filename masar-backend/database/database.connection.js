import dotenv from "dotenv";
import mysql from "mysql2/promise";
import { databaseConfig, sequelize } from "./config/database.js";
import "./models/index.js";
import { seedRolesAndPermissions } from "./seeders/seedRolesAndPermissions.js";

dotenv.config({ quiet: true });

export { sequelize };

const createDatabaseIfNotExists = async () => {
  const databaseName = databaseConfig.database.replaceAll("`", "``");
  const connection = await mysql.createConnection({
    host: databaseConfig.host,
    port: databaseConfig.port,
    user: databaseConfig.username,
    password: databaseConfig.password,
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${databaseName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } finally {
    await connection.end();
  }
};

const quoteIdentifier = (identifier) => `\`${String(identifier).replaceAll("`", "``")}\``;

const getTableName = (model) => {
  const tableName = model.getTableName();
  return typeof tableName === "string" ? tableName : tableName.tableName;
};

const ensureTimestampColumns = async () => {
  const models = Object.values(sequelize.models);

  for (const model of models) {
    const tableName = getTableName(model);
    const timestampFields = [model.rawAttributes.createdAt?.field, model.rawAttributes.updatedAt?.field].filter(Boolean);

    if (timestampFields.length === 0) {
      continue;
    }

    const [existingTables] = await sequelize.query(
      `
        SELECT TABLE_NAME AS tableName
        FROM INFORMATION_SCHEMA.TABLES
        WHERE TABLE_SCHEMA = :database
          AND TABLE_NAME = :tableName
          AND TABLE_TYPE = 'BASE TABLE'
      `,
      {
        replacements: {
          database: databaseConfig.database,
          tableName,
        },
      }
    );

    if (existingTables.length === 0) {
      continue;
    }

    const [existingColumns] = await sequelize.query(
      `
        SELECT COLUMN_NAME AS columnName
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = :database
          AND TABLE_NAME = :tableName
      `,
      {
        replacements: {
          database: databaseConfig.database,
          tableName,
        },
      }
    );

    const existingColumnNames = new Set(existingColumns.map(({ columnName }) => columnName));

    for (const columnName of timestampFields) {
      if (!existingColumnNames.has(columnName)) {
        await sequelize.query(`
          ALTER TABLE ${quoteIdentifier(tableName)}
          ADD COLUMN ${quoteIdentifier(columnName)} DATETIME NULL
        `);
      }
    }
  }
};

const cleanupRedundantIndexes = async () => {
  const [indexes] = await sequelize.query(
    `
      SELECT
        TABLE_NAME AS tableName,
        INDEX_NAME AS indexName,
        NON_UNIQUE AS nonUnique,
        GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX) AS columnsList
      FROM INFORMATION_SCHEMA.STATISTICS
      WHERE TABLE_SCHEMA = :database
      GROUP BY TABLE_NAME, INDEX_NAME, NON_UNIQUE
      ORDER BY TABLE_NAME, columnsList, NON_UNIQUE, INDEX_NAME
    `,
    {
      replacements: {
        database: databaseConfig.database,
      },
    }
  );

  const groupedIndexes = indexes.reduce((groups, index) => {
    if (index.indexName === "PRIMARY" || !index.columnsList) {
      return groups;
    }

    const key = `${index.tableName}:${index.columnsList}`;

    if (!groups.has(key)) {
      groups.set(key, []);
    }

    groups.get(key).push(index);
    return groups;
  }, new Map());

  for (const duplicateIndexes of groupedIndexes.values()) {
    if (duplicateIndexes.length <= 1) {
      continue;
    }

    const sortedIndexes = [...duplicateIndexes].sort((a, b) => {
      if (a.nonUnique !== b.nonUnique) {
        return a.nonUnique - b.nonUnique;
      }

      return a.indexName.localeCompare(b.indexName);
    });

    const [, ...indexesToDrop] = sortedIndexes;

    for (const index of indexesToDrop) {
      try {
        await sequelize.query(`
          ALTER TABLE ${quoteIdentifier(index.tableName)}
          DROP INDEX ${quoteIdentifier(index.indexName)}
        `);
      } catch (error) {
        if (error.original?.code === "ER_LOCK_DEADLOCK" || error.parent?.code === "ER_LOCK_DEADLOCK") {
          console.warn(`Skipped duplicate index ${index.tableName}.${index.indexName} because of a temporary deadlock.`);
          continue;
        }

        console.warn(`Could not drop duplicate index ${index.tableName}.${index.indexName}: ${error.message}`);
      }
    }
  }
};

const fixZeroDateValues = async () => {
  const timestampColumns = ["created_at", "updated_at", "deleted_at", "createdAt", "updatedAt", "deletedAt"];

  const [[modeRow]] = await sequelize.query("SELECT @@SESSION.sql_mode AS sqlMode");
  const originalSqlMode = modeRow.sqlMode || "";
  const cleanupSqlMode = originalSqlMode
    .split(",")
    .filter((mode) => !["STRICT_TRANS_TABLES", "STRICT_ALL_TABLES", "NO_ZERO_DATE", "NO_ZERO_IN_DATE"].includes(mode))
    .join(",");

  await sequelize.query("SET SESSION sql_mode = :cleanupSqlMode", {
    replacements: { cleanupSqlMode },
  });

  try {
    const [columns] = await sequelize.query(
      `
        SELECT TABLE_NAME AS tableName, COLUMN_NAME AS columnName
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = :database
          AND COLUMN_NAME IN (:timestampColumns)
      `,
      {
        replacements: {
          database: databaseConfig.database,
          timestampColumns,
        },
      }
    );

    const columnsByTable = columns.reduce((tables, { tableName, columnName }) => {
      if (!tables.has(tableName)) {
        tables.set(tableName, []);
      }

      tables.get(tableName).push(columnName);
      return tables;
    }, new Map());

    for (const [tableName, columnNames] of columnsByTable.entries()) {
      const setClause = columnNames
        .map(
          (columnName) =>
            `${quoteIdentifier(columnName)} = IF(${quoteIdentifier(columnName)} IS NULL OR ${quoteIdentifier(columnName)} = '0000-00-00 00:00:00', NOW(), ${quoteIdentifier(columnName)})`
        )
        .join(", ");

      const whereClause = columnNames
        .map((columnName) => `${quoteIdentifier(columnName)} IS NULL OR ${quoteIdentifier(columnName)} = '0000-00-00 00:00:00'`)
        .join(" OR ");

      await sequelize.query(`
        UPDATE ${quoteIdentifier(tableName)}
        SET ${setClause}
        WHERE ${whereClause}
      `);
    }
  } finally {
    await sequelize.query("SET SESSION sql_mode = :originalSqlMode", {
      replacements: { originalSqlMode },
    });
  }
};

const syncDatabase = async () => {
  try {
    await sequelize.sync({ alter: true });
  } catch (error) {
    const canFallbackToSafeSync =
      error.original?.code === "ER_CANT_DROP_FIELD_OR_KEY" ||
      error.parent?.code === "ER_CANT_DROP_FIELD_OR_KEY" ||
      error.message?.includes("Too many keys specified");

    if (!canFallbackToSafeSync) {
      throw error;
    }

    console.warn(`Development sync alter warning: ${error.message}`);
    console.warn("Retrying with safe sequelize.sync() without alter.");
    await sequelize.sync();
  }
};

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const isRetryableDatabaseError = (error) =>
  ["ER_TABLE_DEF_CHANGED", "ER_LOCK_DEADLOCK", "ER_LOCK_WAIT_TIMEOUT"].includes(error.original?.code) ||
  ["ER_TABLE_DEF_CHANGED", "ER_LOCK_DEADLOCK", "ER_LOCK_WAIT_TIMEOUT"].includes(error.parent?.code);

const prepareDevelopmentDatabase = async (attempt = 1) => {
  try {
    await ensureTimestampColumns();
    await fixZeroDateValues();
    await cleanupRedundantIndexes();
    await syncDatabase();
  } catch (error) {
    if (!isRetryableDatabaseError(error)) {
      throw error;
    }

    if (attempt >= 3) {
      console.warn(`Development database alter skipped after retries: ${error.message}`);
      console.warn("Continuing with safe sequelize.sync() without alter.");
      await sequelize.sync();
      return;
    }

    console.warn(`Temporary database sync issue: ${error.message}`);
    console.warn(`Retrying development database preparation (${attempt + 1}/3)...`);
    await wait(750 * attempt);
    await prepareDevelopmentDatabase(attempt + 1);
  }
};

export const connectDB = async () => {
  try {
    await createDatabaseIfNotExists();
    await sequelize.authenticate();

    if (process.env.NODE_ENV !== "production") {
      // Development only. Production schema changes should be handled with migrations, not sync alter.
      await prepareDevelopmentDatabase();
    }

    await seedRolesAndPermissions();

    console.log("MySQL database connected and synced successfully");
  } catch (error) {
    console.error("Unable to initialize MySQL database:", error.message);
    process.exit(1);
  }
};
