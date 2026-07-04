import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import multer from "multer";
import { AppError } from "../../utils/appError.js";

const DEFAULT_UPLOAD_PATH = "uploads";
const DEFAULT_MAX_FILE_SIZE = 10 * 1024 * 1024;
const DEFAULT_ALLOWED_MIME_PREFIXES = ["image/", "video/"];

const ensureUploadDirectory = (uploadPath) => {
  fs.mkdirSync(uploadPath, { recursive: true });
};

const sanitizeFileName = (fileName) =>
  path
    .basename(fileName)
    .replaceAll(/\s+/g, "-")
    .replaceAll(/[^a-zA-Z0-9._-]/g, "");

const createFileFilter = (allowedMimePrefixes) => (req, file, cb) => {
  const isAllowed = allowedMimePrefixes.some((mimePrefix) => file.mimetype.startsWith(mimePrefix));

  if (!isAllowed) {
    return cb(new AppError("Only images and videos are allowed!", 400), false);
  }

  return cb(null, true);
};

export const fileUplode = (options = {}) => {
  const {
    uploadPath = DEFAULT_UPLOAD_PATH,
    maxFileSize = DEFAULT_MAX_FILE_SIZE,
    allowedMimePrefixes = DEFAULT_ALLOWED_MIME_PREFIXES,
  } = options;

  ensureUploadDirectory(uploadPath);

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const extension = path.extname(file.originalname);
      const originalName = sanitizeFileName(path.basename(file.originalname, extension));
      cb(null, `${randomUUID()}-${originalName}${extension}`);
    },
  });

  return multer({
    storage,
    fileFilter: createFileFilter(allowedMimePrefixes),
    limits: {
      fileSize: maxFileSize,
    },
  });
};

export const fileUpload = fileUplode;

export const uploadSingleFile = (fieldName, options) => fileUplode(options).single(fieldName);

export const uploadArrayOfFiles = (fieldName, maxCount = 10, options) => fileUplode(options).array(fieldName, maxCount);

export const uploadFields = (fields, options) => fileUplode(options).fields(fields);

export default fileUplode;
