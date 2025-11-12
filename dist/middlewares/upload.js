"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.upload = exports.uploadImage = void 0;
const multer_1 = __importDefault(require("multer")); // @types/multer
const path_1 = __importDefault(require("path"));
const storage = multer_1.default.diskStorage({
    destination: (_req, _file, cb) => cb(null, "uploads"),
    filename: (_req, file, cb) => {
        const ext = path_1.default.extname(file.originalname);
        const base = path_1.default
            .basename(file.originalname, ext)
            .replace(/\s+/g, "_")
            .slice(0, 80);
        cb(null, `${base}-${Date.now()}${ext}`);
    },
});
// Image-only filter
const imageOnlyFilter = (_req, file, cb) => {
    const ok = ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.mimetype);
    if (!ok) {
        return cb(new Error("Only image files are allowed (jpg, png, webp, gif)"));
    }
    cb(null, true);
};
// Common safe file types filter (images, pdf, office docs, text, archives, media)
const commonFilesFilter = (_req, file, cb) => {
    const allowed = new Set([
        // images
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif",
        // docs
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.ms-powerpoint",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "text/csv",
        "text/plain",
        "application/json",
        // archives
        "application/zip",
        "application/x-zip-compressed",
        "application/x-rar-compressed",
        "application/x-7z-compressed",
        // media
        "video/mp4",
        "audio/mpeg",
    ]);
    if (!allowed.has(file.mimetype)) {
        return cb(new Error(`File type not allowed: ${file.mimetype || "unknown"}`));
    }
    cb(null, true);
};
// Export two helpers: image-only and generic common files
exports.uploadImage = (0, multer_1.default)({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB for images
    fileFilter: imageOnlyFilter,
});
exports.upload = (0, multer_1.default)({
    storage,
    limits: { fileSize: 20 * 1024 * 1024 }, // 20MB for common files
    fileFilter: commonFilesFilter,
});
//# sourceMappingURL=upload.js.map