import { AppError } from "../utils/appError.js";

const getRequestFiles = (req) => {
  if (req.file) {
    return { file: req.file };
  }

  if (req.files) {
    return { files: req.files };
  }

  return {};
};

const formatJoiError = (error) => error.details.map((detail) => detail.message).join(", ");

class ValidationMiddleware {
  validate(schema) {
    return (req, res, next) => {
      if (!schema?.validate && typeof schema !== "object") {
        return next(new AppError("Invalid validation schema", 500));
      }

      if (schema.validate) {
        const payload = {
          ...req.params,
          ...req.body,
          ...req.query,
          ...getRequestFiles(req),
        };

        const { error } = schema.validate(payload, {
          abortEarly: false,
          allowUnknown: true,
          stripUnknown: false,
        });

        if (!error) {
          return next();
        }

        return next(new AppError(formatJoiError(error), 400));
      }

      const schemaMap = {
        params: req.params,
        body: req.body,
        query: req.query,
        file: req.file,
        files: req.files,
      };

      for (const [key, value] of Object.entries(schemaMap)) {
        if (!schema[key]) {
          continue;
        }

        const { error, value: validatedValue } = schema[key].validate(value || {}, {
          abortEarly: false,
          allowUnknown: true,
          stripUnknown: true,
        });

        if (error) {
          return next(new AppError(formatJoiError(error), 400));
        }

        if (["params", "body"].includes(key)) {
          req[key] = validatedValue;
        }

        if (key === "query") {
          try {
            delete req.query;
            req.query = validatedValue;
          } catch (e) {
            if (req.query && typeof req.query === "object") {
              for (const prop of Object.keys(req.query)) {
                delete req.query[prop];
              }
              Object.assign(req.query, validatedValue);
            } else {
              req.query = validatedValue;
            }
          }
        }
      }

      return next();
    };
  }
}

export const validationMiddleware = new ValidationMiddleware();

export default validationMiddleware;
