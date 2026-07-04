import { AppError } from "../utils/appError.js";

const serializeError = (err) => {
  try {
    return JSON.stringify(err, Object.getOwnPropertyNames(err), 2);
  } catch {
    return "[Unable to serialize error]";
  }
};

const logDatabaseError = (err) => {
  if (err.sql) {
    console.error("-> SQL:", err.sql);
  }

  if (!err.parent) {
    return;
  }

  console.error("-> DB Error Code:", err.parent.code);
  console.error("-> DB Error Detail:", err.parent.detail || err.parent.message);
  console.error("-> DB Error Table:", err.parent.table);
  console.error("-> DB Error Column:", err.parent.column);
  console.error("-> DB Error Constraint:", err.parent.constraint);
  console.error("-> DB Error Schema:", err.parent.schema);
  console.error("-> DB Error Routine:", err.parent.routine);
  console.error("-> DB Error Where:", err.parent.where);
  console.error("-> DB Error Hint:", err.parent.hint);
};

class ErrorHandling {
  handleError(err, req, res, next) {
    console.error(`Error: ${err.message}`, err.stack);
    console.error("-> Full error object:", serializeError(err));
    logDatabaseError(err);

    let statusCode = err.statusCode || 500;
    let message = "Internal server error";
    let context = {};

    if (err.name === "SequelizeUniqueConstraintError") {
      statusCode = 400;
      message = err.parent?.detail || err.errors?.[0]?.message || "Duplicate entry";
      context = {
        table: err.parent?.table,
        constraint: err.parent?.constraint,
        fields: err.fields,
        sql: err.sql,
      };
    }

    if (err.name === "SequelizeForeignKeyConstraintError") {
      statusCode = 400;
      message = err.parent?.detail || err.original?.detail || "Foreign key constraint violation";
      context = {
        table: err.parent?.table,
        constraint: err.parent?.constraint,
        fields: err.fields,
        value: err.value,
        sql: err.sql,
      };
    }

    if (err.name === "SequelizeValidationError") {
      statusCode = 400;
      message = err.errors?.map((error) => error.message).join("; ") || "Validation error";
      context = {
        details: err.errors?.map((error) => ({
          field: error.path,
          value: error.value,
          type: error.type,
        })),
      };
    }

    if (err.name === "SequelizeDatabaseError") {
      statusCode = 400;
      message = err.parent?.detail || err.parent?.message || err.message || "Database operation failed";
      context = {
        table: err.parent?.table,
        column: err.parent?.column,
        dataType: err.parent?.dataType,
        constraint: err.parent?.constraint,
        sql: err.sql,
        code: err.parent?.code,
        routine: err.parent?.routine,
      };
    }

    if (err.name === "SequelizeConnectionError" || err.name === "SequelizeConnectionRefusedError") {
      statusCode = 503;
      message = "Database connection failed";
      context = { detail: err.parent?.message || err.message };
    }

    if (err.name === "JsonWebTokenError") {
      statusCode = 401;
      message = "Invalid token. Please log in again.";
    }

    if (err.name === "TokenExpiredError") {
      statusCode = 401;
      message = "Your token has expired. Please log in again.";
    }

    if (err.code === "ERR_MODULE_NOT_FOUND" || err.code === "MODULE_NOT_FOUND") {
      statusCode = 500;
      message = "A required server module could not be loaded";
      context = {
        moduleUrl: err.url,
        code: err.code,
      };
    }

    if (err instanceof AppError) {
      statusCode = err.statusCode;
      message = err.message;
      context = err.context || {};
    }

    return res.status(statusCode).json({
      meta: {
        status: statusCode,
        success: false,
      },
      error: {
        message,
        ...(Object.keys(context).length > 0 && { context }),
      },
    });
  }
}

export const errorHandling = new ErrorHandling();

export default errorHandling;
