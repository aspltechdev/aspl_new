import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";

// Banner upload directory
const uploadDirectory = path.resolve("uploads/banners");

// Create directory if it doesn't exist
fs.mkdirSync(uploadDirectory, { recursive: true });

// Multer storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    cb(null, `${crypto.randomUUID()}${extension}`);
  },
});

// Allowed image formats
const allowedMimeTypes = {
  ".jpg": ["image/jpeg"],
  ".jpeg": ["image/jpeg"],
  ".png": ["image/png"],
  ".webp": ["image/webp"],
  ".gif": ["image/gif"],
};

// File validation
const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();

  const allowed = allowedMimeTypes[extension];

  if (!allowed || !allowed.includes(file.mimetype)) {
    return cb(
      new Error("Only JPG, JPEG, PNG, WEBP and GIF images are allowed")
    );
  }

  cb(null, true);
};

// Multer configuration
const bannerUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
    files: 1,
  },
});

export default bannerUpload;