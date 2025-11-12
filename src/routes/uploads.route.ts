import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { upload, uploadImage } from "../middlewares/upload";
import multer from "multer";
import path from "path";
import { randomUUID } from "crypto";
import { uploadBufferToS3, getPresignedGetUrl } from "../utils/s3";
// no external mime inference needed; fall back to .bin when missing
const router = Router();
router.post("/", authMiddleware, upload.single("file"), (req, res) => {
  res.json({
    url: `/uploads/${req.file!.filename}`,
    name: req.file!.originalname,
    size: req.file!.size,
    mime: req.file!.mimetype,
  });
});

// Image-only upload convenience route
router.post("/image", authMiddleware, uploadImage.single("file"), (req, res) => {
  res.json({
    url: `/uploads/${req.file!.filename}`,
    name: req.file!.originalname,
    size: req.file!.size,
    mime: req.file!.mimetype,
  });
});

export default router;

// ===== S3 upload (using EC2 IAM Role credentials) =====
const mem = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

router.post("/s3", authMiddleware, mem.single("file"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });
    const bucket = process.env.S3_BUCKET as string;
    if (!bucket) return res.status(500).json({ error: "S3_BUCKET not configured" });

    const extFromName = path.extname(req.file.originalname);
    const ext = extFromName || ".bin";
    const key = `uploads/${new Date().toISOString().slice(0, 10)}/${randomUUID()}${ext}`;

    await uploadBufferToS3({
      bucket,
      key,
      body: req.file.buffer,
      contentType: req.file.mimetype,
      acl: "private", // để bucket/private by default
    });

    // Nếu bạn muốn public ngay, set ACL public-read và tự build URL công khai như trước.
    // Ở đây ta trả cả presignedUrl để đọc private object an toàn.
    const expiresIn = Number(process.env.S3_URL_TTL || 60 * 60 * 24 * 7); // default 7 days
    const presignedUrl = await getPresignedGetUrl({ bucket, key, expiresIn });

    res.json({
      key,
      presignedUrl, // link tạm thời để FE hiển thị/tải file
      name: req.file.originalname,
      size: req.file.size,
      mime: req.file.mimetype,
    });
  } catch (err) {
    next(err);
  }
});

// S3 upload public-read: trả về URL công khai vĩnh viễn
router.post("/s3/public", authMiddleware, mem.single("file"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });
    const bucket = process.env.S3_BUCKET as string;
    const region = process.env.S3_REGION || "ap-southeast-1";
    if (!bucket) return res.status(500).json({ error: "S3_BUCKET not configured" });

    const extFromName = path.extname(req.file.originalname);
    const ext = extFromName || ".bin";
    const key = `uploads/${new Date().toISOString().slice(0, 10)}/${randomUUID()}${ext}`;

    await uploadBufferToS3({
      bucket,
      key,
      body: req.file.buffer,
      contentType: req.file.mimetype,
      acl: "public-read", // công khai để hiển thị trực tiếp
    });

    const url = `https://${bucket}.s3.${region}.amazonaws.com/${key}`;

    res.json({
      key,
      url,
      name: req.file.originalname,
      size: req.file.size,
      mime: req.file.mimetype,
    });
  } catch (err) {
    next(err);
  }
});

// Lấy presigned URL để đọc file S3 khi link cũ hết hạn
router.get("/s3", authMiddleware, async (req, res, next) => {
  try {
    const bucket = process.env.S3_BUCKET as string;
    const key = String((req.query as any).key || "");
    if (!bucket || !key) return res.status(400).json({ error: "Missing bucket or key" });
    const expiresIn = Number(process.env.S3_URL_TTL || 60 * 60 * 24 * 7);
    const presignedUrl = await getPresignedGetUrl({ bucket, key, expiresIn });
    res.json({ key, presignedUrl, expiresIn });
  } catch (err) {
    next(err);
  }
});