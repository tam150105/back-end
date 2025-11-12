"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = requireAuth;
const jwt_1 = require("../utils/jwt");
const JWT_SECRET = process.env.JWT_SECRET || "supersecret";
function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
        {
            return res.status(401).json({ message: "Authorization header missing or invalid" });
        }
    }
    const token = authHeader.split(' ')[1];
    try {
        const payLoad = (0, jwt_1.verifyAccessToken)(token ?? '');
        console.log("Decoded token payload:", payLoad); // 👉 log ra đây
        req.user = payLoad;
        console.log("Decoded token payload:", payLoad);
        next();
    }
    catch (err) {
        if (err.name === "TokenExpiredError") {
            return res.status(401).json({ message: "Token expired" });
        }
        return res.status(401).json({ message: "Invalid token" });
    }
}
//# sourceMappingURL=requireAuth.js.map