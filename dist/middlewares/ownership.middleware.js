"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireSelfOrRoles = requireSelfOrRoles;
const mongoose_1 = __importDefault(require("mongoose"));
/**
 * Cho phép nếu:
 *  - user là chủ sở hữu (req.user.sub === req.params.userId), hoặc
 *  - user có 1 trong các role cho phép
 */
function requireSelfOrRoles(idParam, // tên param chứa userId, ví dụ "userId"
...allowed) {
    return (req, res, next) => {
        const current = req.user; // gán ở authMiddleware sau khi verify JWT
        if (!current) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const targetId = req.params[idParam];
        if (!targetId || !mongoose_1.default.isValidObjectId(targetId)) {
            return res.status(400).json({ message: "Invalid target user id" });
        }
        const isOwner = String(current.sub) === String(targetId);
        const hasRole = allowed.includes(current.role);
        if (!isOwner && !hasRole) {
            return res.status(403).json({ message: "Forbidden" });
        }
        next();
    };
}
//# sourceMappingURL=ownership.middleware.js.map