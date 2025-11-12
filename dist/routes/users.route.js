"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const users_controller_1 = require("../controllers/users.controller");
const users_controller_2 = require("../controllers/users.controller");
const ownership_middleware_1 = require("../middlewares/ownership.middleware");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const upload_1 = require("../middlewares/upload");
const user_model_1 = require("../models/user.model");
const mongoose_1 = __importDefault(require("mongoose"));
const router = (0, express_1.Router)();
// Define fixed routes before dynamic ":id" to avoid conflicts
router.get("/me", auth_middleware_1.authMiddleware, async (req, res) => {
    const { email } = req.user;
    const user = await user_model_1.UserModel.findOne({ email }).select("-passwordHash");
    if (!user)
        return res.status(404).json({ message: "User not found" });
    res.json(user);
});
router.get("/", users_controller_1.listUsers); // offset pagination + filter/sort
router.get("/search", auth_middleware_1.authMiddleware, users_controller_1.searchUsers); // Tìm kiếm users
router.get("/feed", users_controller_1.feedUsers); // keyset pagination (infinite scroll)
router.post("/", users_controller_1.createUser);
router.put("/:id", users_controller_1.updateUser);
router.delete("/:id", users_controller_1.deleteUser);
router.post("/avatar", auth_middleware_1.authMiddleware, upload_1.upload.single("avatar"), users_controller_2.updateAvatar);
router.patch("/username", auth_middleware_1.authMiddleware, users_controller_1.updateUsername); // Đổi username riêng
router.patch("/me/status", auth_middleware_1.authMiddleware, users_controller_1.updateOnlineStatus); // Update online status
router.post("/online-status", auth_middleware_1.authMiddleware, users_controller_1.getOnlineUsers); // Get online status for multiple users
router.get("/:id", users_controller_1.getUserById);
// Cập nhật hồ sơ của chính mình (không cần truyền ObjectId)
const updateSelf = async (req, res) => {
    const selfId = req.user?.sub;
    if (!selfId || !mongoose_1.default.isValidObjectId(selfId)) {
        return res.status(401).json({ message: "Unauthorized" });
    }
    const { name, avatar, username } = req.body;
    const update = {};
    if (typeof name === "string")
        update.name = name.trim();
    if (typeof avatar === "string")
        update.avatar = avatar.trim();
    if (typeof username === "string") {
        // Cho phép gửi kèm username từ UI nhưng không chặn cập nhật nếu format sai
        const candidateRaw = username.trim().toLowerCase().replace(/^@+/, "");
        if (candidateRaw) {
            if (/^[a-z0-9.]{3,50}$/.test(candidateRaw)) {
                const exists = await user_model_1.UserModel.findOne({ username: candidateRaw, _id: { $ne: selfId } });
                if (exists) {
                    return res.status(409).json({ message: "Username already taken" });
                }
                update.username = candidateRaw;
            }
            // else: bỏ qua username không hợp lệ, tiếp tục cập nhật các field khác (vd. avatar)
        }
    }
    const user = await user_model_1.UserModel.findByIdAndUpdate(selfId, update, { new: true }).select("-passwordHash");
    if (!user) {
        return res.status(404).json({ message: "User not found" });
    }
    return res.json(user);
};
router.patch("/me", auth_middleware_1.authMiddleware, updateSelf);
router.put("/me", auth_middleware_1.authMiddleware, updateSelf);
router.patch("/:userId", auth_middleware_1.authMiddleware, (0, ownership_middleware_1.requireSelfOrRoles)("userId", "admin", "manager"), async (req, res) => {
    const { userId } = req.params;
    if (!mongoose_1.default.isValidObjectId(userId)) {
        return res.status(400).json({ message: "Invalid user id" });
    }
    const { name, avatar, username } = req.body;
    const update = {};
    if (typeof name === "string")
        update.name = name.trim();
    if (typeof avatar === "string")
        update.avatar = avatar.trim();
    if (typeof username === "string") {
        const candidate = username.trim().toLowerCase();
        if (candidate) {
            if (!/^[a-z0-9.]{3,50}$/.test(candidate)) {
                return res.status(400).json({ message: "Invalid username. Use 3-50 chars: a-z, 0-9, ." });
            }
            const exists = await user_model_1.UserModel.findOne({ username: candidate, _id: { $ne: userId } });
            if (exists) {
                return res.status(409).json({ message: "Username already taken" });
            }
            update.username = candidate;
        }
    }
    const user = await user_model_1.UserModel.findByIdAndUpdate(userId, update, { new: true }).select("-passwordHash");
    if (!user) {
        return res.status(404).json({ message: "User not found" });
    }
    return res.json(user);
});
exports.default = router;
//# sourceMappingURL=users.route.js.map