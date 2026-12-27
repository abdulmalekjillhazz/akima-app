import multer from "multer";
import type { RequestHandler } from "express";

const MAX_ASSET_BYTES = 8 * 1024 * 1024;
const parseSingleImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_ASSET_BYTES, files: 1 },
}).single("file");

export const assetUploadMiddleware: RequestHandler = (req, res, next) => {
  parseSingleImage(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      const tooLarge = err.code === "LIMIT_FILE_SIZE";
      res.status(tooLarge ? 413 : 400).json({
        ok: false,
        message: tooLarge
          ? "Image must be 8 MB or smaller."
          : "Upload one image file using the file field.",
      });
      return;
    }
    if (err) {
      next(err);
      return;
    }
    next();
  });
};
