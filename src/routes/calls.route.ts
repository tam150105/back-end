// src/routes/calls.route.ts
import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { initiateCall, getCallHistory, endCall } from "../controllers/calls.controller";

const router = Router();
router.use(authMiddleware);

router.post("/initiate", initiateCall);
router.get("/history", getCallHistory);
router.post("/:callId/end", endCall);

export default router;