import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { requireDocOwnerOrRole } from "../middlewares/ownershipDoc.middleware";
import { OrderModel } from "../models/order.model";

import mongoose from "mongoose";

const router = Router();

router.get("/", authMiddleware, async (req, res) => {
  const u = (req as any).user;
  const { user } = req.query;

  let query : any = {};
  if (u.role === "admin" || u.role === "manager") {
    if (typeof user === "string" && mongoose.isValidObjectId(user)) query.user = user;
  } else {
    query.user = u.sub; // chỉ xem của mình
  }

  const orders = await OrderModel.find(query).sort({ createdAt: -1 });
  res.json(orders);
});
router.patch("/:orderId",
  authMiddleware,
  requireDocOwnerOrRole(OrderModel, "orderId", "user", "admin", "manager"),
  async (req, res) => {
    const current = (req as any).user;
    const { status } = req.body;

    // whitelist
    const allowed = ["pending", "paid", "shipped", "cancelled"];
    if (!allowed.includes(status)) return res.status(400).json({ message: "Invalid status" });

    // Nếu là owner thì chỉ được hủy đơn (ví dụ chính sách)
    if (current.role === "user" && status !== "cancelled") {
      return res.status(403).json({ message: "Owner can only cancel own order" });
    }

    const updated = await OrderModel.findByIdAndUpdate(
      req.params.orderId,
      { status },
      { new: true }
    );
    res.json(updated);
  }
);

export default router;