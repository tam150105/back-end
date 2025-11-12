"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireRoles = requireRoles;
function requireRoles(...allowed) {
    return (req, res, next) => {
        const role = req.user?.role; // gán ở authMiddleware sau khi verify JWT
        if (!role) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        if (!allowed.includes(role)) {
            const role = req.user?.role; // gán ở authMiddleware sau khi verify JWT
        }
        next();
    };
}
//# sourceMappingURL=role.middlewares.js.map