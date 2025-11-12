"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireDocOwnerOrRole = requireDocOwnerOrRole;
const mongoose_1 = __importDefault(require("mongoose"));
/**
 * Kiểm tra quyền theo document trong DB:
 * - Lấy doc theo :id param
 * - So sánh doc[ownerField] với currentUser.sub
 * - Nếu không phải owner thì phải có 1 trong các allowedRoles
 *
 * @param model         Mongoose model (vd: OrderModel)
 * @param idParam       Tên param chứa id (vd: "orderId")
 * @param ownerField    Trường owner trong doc (vd: "user")
 * @param allowedRoles  Vai trò được bypass ownership (vd: ["admin","manager"])
 */
function requireDocOwnerOrRole(model, idParam, ownerField, ...allowedRoles) {
    return async (req, res, next) => {
        try {
            const current = req.user; // { sub, email, role }
            if (!current) {
                return res.status(401).json({ message: "Unauthorized" });
            }
            const docId = req.params[idParam];
            if (!docId || !mongoose_1.default.isValidObjectId(docId)) {
                return res.status(400).json({ message: "Invalid id" });
            }
            const doc = await model.findById(docId).lean();
            if (!doc) {
                return res.status(404).json({ message: "Document not found" });
            }
            const isOwner = doc[ownerField]?.toString() === current.sub;
            const hasRole = allowedRoles.includes(current.role);
            if (!isOwner && !hasRole) {
                return res.status(403).json({ message: "Forbidden: not owner nor privileged role" });
            } // optional: gắn doc để controller dùng lại, tránh query 2 lần
            req._doc = doc;
            next();
        }
        catch (err) {
            return res.status(500).json({ message: "Ownership check failed", error: err.message });
        }
    };
}
//# sourceMappingURL=ownershipDoc.middleware.js.map