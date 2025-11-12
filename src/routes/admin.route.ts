import express from "express";
import { requireAuth } from "../middlewares/requireAuth";
import { requireRole } from "../middlewares/requireRole";
import { requireRoles } from  "../middlewares/role.middlewares";
import { authMiddleware } from "../middlewares/auth.middleware";


const router = express.Router();

router.get("/users", requireAuth, requireRole("admin"), (req, res) => {
  res.json({ message: "Only admin can see this" });
});
router.get("/dashboard", authMiddleware, requireRoles("admin"), (req, res) => {
  res.json({ message: "Admin can see this" });
});

// Admin hoặc Manager đều vào được
router.get("/stats", authMiddleware, requireRoles("admin", "manager"), (req, res) => {
  res.json({ message: "Admin/Manager stats: OK" });
}); 

export default router;
