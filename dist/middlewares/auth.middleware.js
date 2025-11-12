"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authMiddleware = void 0;
const jwt_1 = require("../utils/jwt");
const authMiddleware = (req, res, next) => {
    try {
        console.log("Auth header:", req.headers.authorization);
        console.log("Request URL:", req.url);
        console.log("Request method:", req.method);
        const auth = req.headers.authorization || "";
        const [, token] = auth.split(" ");
        console.log("Token:", token);
        if (!token) {
            console.log("No token provided");
            return res.status(401).json({ message: "No token provided" });
        }
        const payload = (0, jwt_1.verifyAccessToken)(token); // dùng cùng secret với utils/jwt.ts
        console.log("Decoded payload:", payload);
        req.user = payload;
        next();
    }
    catch (err) {
        console.log("Auth error:", err.message);
        return res.status(403).json({ message: "Unauthorized", error: err.message });
    }
};
exports.authMiddleware = authMiddleware;
//# sourceMappingURL=auth.middleware.js.map