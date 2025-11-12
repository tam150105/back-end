"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// src/routes/calls.route.ts
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const calls_controller_1 = require("../controllers/calls.controller");
const router = (0, express_1.Router)();
router.use(auth_middleware_1.authMiddleware);
router.post("/initiate", calls_controller_1.initiateCall);
router.get("/history", calls_controller_1.getCallHistory);
router.post("/:callId/end", calls_controller_1.endCall);
exports.default = router;
//# sourceMappingURL=calls.route.js.map