"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const ownershipDoc_middleware_1 = require("../middlewares/ownershipDoc.middleware");
const order_model_1 = require("../models/order.model");
const mongoose_1 = __importDefault(require("mongoose"));
const router = (0, express_1.Router)();
router.get("/", auth_middleware_1.authMiddleware, async (req, res) => {
    const u = req.user;
    const { user } = req.query;
    let query = {};
    if (u.role === "admin" || u.role === "manager") {
        if (typeof user === "string" && mongoose_1.default.isValidObjectId(user))
            query.user = user;
    }
    else {
        query.user = u.sub; // chỉ xem của mình
    }
    const orders = await order_model_1.OrderModel.find(query).sort({ createdAt: -1 });
    res.json(orders);
});
router.patch("/:orderId", auth_middleware_1.authMiddleware, (0, ownershipDoc_middleware_1.requireDocOwnerOrRole)(order_model_1.OrderModel, "orderId", "user", "admin", "manager"), async (req, res) => {
    const current = req.user;
    const { status } = req.body;
    // whitelist
    const allowed = ["pending", "paid", "shipped", "cancelled"];
    if (!allowed.includes(status))
        return res.status(400).json({ message: "Invalid status" });
    // Nếu là owner thì chỉ được hủy đơn (ví dụ chính sách)
    if (current.role === "user" && status !== "cancelled") {
        return res.status(403).json({ message: "Owner can only cancel own order" });
    }
    const updated = await order_model_1.OrderModel.findByIdAndUpdate(req.params.orderId, { status }, { new: true });
    res.json(updated);
});
exports.default = router;
//# sourceMappingURL=orders.route.js.map