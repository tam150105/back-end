"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const path_1 = __importDefault(require("path"));
const helmet_1 = __importDefault(require("helmet"));
const cors_1 = __importDefault(require("cors"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const users_route_1 = __importDefault(require("./routes/users.route"));
const auth_route_1 = __importDefault(require("./routes/auth.route"));
const admin_route_1 = __importDefault(require("./routes/admin.route"));
const orders_route_1 = __importDefault(require("./routes/orders.route"));
const logger_1 = require("./middlewares/logger");
const errorHandler_1 = require("./middlewares/errorHandler");
const AppError_1 = require("./utils/AppError");
const auth_middleware_1 = require("./middlewares/auth.middleware");
const user_model_1 = require("./models/user.model");
const crypto_1 = __importDefault(require("crypto"));
const todos_route_1 = __importDefault(require("./routes/todos.route"));
const conversations_route_1 = __importDefault(require("./routes/conversations.route"));
const uploads_route_1 = __importDefault(require("./routes/uploads.route"));
const calls_route_1 = __importDefault(require("./routes/calls.route"));
const app = (0, express_1.default)();
// để Express hiểu IP thật khi chạy sau Nginx/Cloudflare (nếu có)
app.set("trust proxy", 1);
app.use(express_1.default.json());
const defaultOrigin = process.env.FRONTEND_ORIGIN || "http://localhost:8081";
const envOrigins = (process.env.FRONTEND_ORIGINS || "")
    .split(",")
    .map(s => s.trim())
    .filter(Boolean);
// Add common development IPs and localhost variants
const developmentOrigins = [
    "http://localhost:8081",
    "http://127.0.0.1:8081",
    "http://10.60.242.171:8081", // Your current frontend IP
    "http://192.168.1.1:8081", // Common local network IP
    "http://192.168.0.1:8081" // Another common local network IP
];
const staticWhitelist = new Set([defaultOrigin, ...envOrigins, ...developmentOrigins]);
const regexWhitelist = [
    /^https:\/\/.*\.vercel\.app$/i, // cho phép mọi app Vercel https
    /^https:\/\/.*\.netlify\.app$/i, // cho phép mọi app Netlify https
    /^https:\/\/.*\.ngrok-free\.app$/i, // cho phép mọi domain ngrok-free https
    /^https:\/\/.*\.ngrok\.app$/i, // cho phép ngrok (gói có phí)
    /^https:\/\/.*\.ngrok-free\.dev$/i, // cho phép ngrok-free.dev https (môi trường của bạn)
    /^http:\/\/10\.\d+\.\d+\.\d+:\d+$/, // Allow any 10.x.x.x IP for development
    /^http:\/\/192\.168\.\d+\.\d+:\d+$/, // Allow any 192.168.x.x IP for development
    /^http:\/\/127\.0\.0\.1:\d+$/, // Allow localhost with any port
    /^http:\/\/localhost:\d+$/, // Allow localhost with any port
];
// Debug: in ra whitelist để xác nhận bản build đang chạy
console.log("[HTTP] CORS origins:", Array.from(staticWhitelist));
console.log("[HTTP] CORS regex patterns:", regexWhitelist.map(r => r.toString()));
const corsOptions = {
    origin(origin, cb) {
        if (!origin)
            return cb(null, true); // Postman, server-to-server
        if (staticWhitelist.has(origin))
            return cb(null, true);
        if (regexWhitelist.some(r => r.test(origin)))
            return cb(null, true);
        return cb(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
};
app.use((0, cors_1.default)(corsOptions));
app.use(logger_1.logger);
app.use("/conversations", conversations_route_1.default);
app.use("/files", uploads_route_1.default);
// Middleware CSP với nonce
app.use((req, res, next) => {
    const nonce = crypto_1.default.randomBytes(16).toString("base64");
    res.locals.nonce = nonce;
    res.setHeader("Content-Security-Policy", [
        "default-src 'self'", // chỉ cho phép tài nguyên từ chính server
        `script-src 'self' 'nonce-${nonce}'`, // chỉ script có nonce mới chạy
        "object-src 'none'", // chặn Flash/plug-in cũ
        "base-uri 'self'", // chặn base href lạ
        "frame-ancestors 'none'", // chặn nhúng iframe
        "upgrade-insecure-requests", // tự nâng http->https nếu có
    ].join("; "));
    next();
});
// ===== CORS an toàn với whitelist =====
// (Đã bật ở trên; không đăng ký app.options("*") để tránh lỗi path-to-regexp trên Express 5)
// ===== Helmet headers =====
app.use((0, helmet_1.default)({
    contentSecurityPolicy: false,
}));
app.use(helmet_1.default.frameguard({ action: "deny" }));
app.use(helmet_1.default.noSniff());
app.use(helmet_1.default.referrerPolicy({ policy: "strict-origin-when-cross-origin" }));
// Khi lên PROD HTTPS ổn định, bật HSTS
// app.use(helmet.hsts({ maxAge: 15552000, includeSubDomains: true, preload: true }));
// ===== Rate limit: 100 requests / 15 phút / IP =====
const limiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000,
    max: 360,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "DMM đăng nhập nhiều vc, spam ít thôi" },
});
app.use(limiter);
// Route test
app.get("/security/ping", (_req, res) => {
    res.json({ ok: true, msg: "security headers ready" });
});
// Root route
app.get("/", (_req, res) => {
    res.json({
        message: "Welcome to User Management API",
        endpoints: {
            health: "/health",
            users: "/users",
        },
    });
});
app.get("/test-csp", (req, res) => {
    const nonce = res.locals.cspNonce;
    res.type("html").send(`
    <!doctype html>
    <html>
      <head><meta charset="utf-8"><title>CSP Test</title></head>
      <body>
        <h1>CSP Test</h1>

        <!-- ✅ Script hợp lệ: có nonce -->
        <script nonce="${nonce}">
          console.log("✅ Script hợp lệ chạy được");
          document.body.insertAdjacentHTML('beforeend', '<p>✅ Script hợp lệ chạy OK</p>');
        </script>

        <!-- ❌ Script KHÔNG có nonce: sẽ bị CSP chặn -->
        <script>
          console.log("❌ Script này sẽ bị chặn");
          document.body.insertAdjacentHTML('beforeend', '<p>❌ Script này lẽ ra bị chặn</p>');
        </script>
      </body>
    </html>
  `);
});
// Health check
app.get("/health", (_req, res) => res.json({ ok: true }));
// Routers
app.use("/admin", admin_route_1.default);
app.use("/users", users_route_1.default);
app.use("/auth", auth_route_1.default);
app.use("/calls", calls_route_1.default);
app.use("/todos", todos_route_1.default);
app.use("/orders", orders_route_1.default);
app.use("/uploads", express_1.default.static(path_1.default.join(__dirname, "../uploads")));
// Route test /me
app.get("/me", auth_middleware_1.authMiddleware, async (req, res) => {
    const userId = req.user.sub;
    const user = await user_model_1.UserModel.findById(userId).select("-passwordHash");
    if (!user) {
        return res.status(404).json({ message: "User not found" });
    }
    res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar || "",
        isEmailVerified: user.isEmailVerified,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
    });
});
// 404 handler
app.use((_req, _res, next) => next(new AppError_1.AppError("Route not found", 404)));
// Error handler
app.use(errorHandler_1.errorHandler);
exports.default = app;
//# sourceMappingURL=app.js.map