"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const requireAuth_1 = require("../middlewares/requireAuth");
const requireRole_1 = require("../middlewares/requireRole");
const role_middlewares_1 = require("../middlewares/role.middlewares");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const router = express_1.default.Router();
router.get("/users", requireAuth_1.requireAuth, (0, requireRole_1.requireRole)("admin"), (req, res) => {
    res.json({ message: "Only admin can see this" });
});
router.get("/dashboard", auth_middleware_1.authMiddleware, (0, role_middlewares_1.requireRoles)("admin"), (req, res) => {
    res.json({ message: "Admin can see this" });
});
// Admin hoặc Manager đều vào được
router.get("/stats", auth_middleware_1.authMiddleware, (0, role_middlewares_1.requireRoles)("admin", "manager"), (req, res) => {
    res.json({ message: "Admin/Manager stats: OK" });
});
exports.default = router;
//# sourceMappingURL=admin.route.js.map