import { Router } from "express";

import { getAllUsers, getUserById, createUser, updateUser, deleteUser, listUsers, feedUsers, updateUsername, searchUsers, updateOnlineStatus, getOnlineUsers } from "../controllers/users.controller";
import validateUser from "../middlewares/validateUser";
import { asyncHandler } from "../utils/asyncHandler";
import { requireAuth } from "../middlewares/requireAuth";
import { updateAvatar } from "../controllers/users.controller";
import { requireSelfOrRoles } from "../middlewares/ownership.middleware";


import { authMiddleware } from "../middlewares/auth.middleware";
import { upload } from "../middlewares/upload";
import { UserModel } from "../models/user.model";
import mongoose from "mongoose";

const router = Router();
// Define fixed routes before dynamic ":id" to avoid conflicts
router.get("/me", authMiddleware, async (req, res) => {
  const { email } = (req as any).user;
  const user = await UserModel.findOne({ email }).select("-passwordHash");
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json(user);
});
router.get("/", listUsers);        // offset pagination + filter/sort
router.get("/search", authMiddleware, searchUsers); // Tìm kiếm users
router.get("/feed", feedUsers);    // keyset pagination (infinite scroll)
router.post("/", createUser);
router.put("/:id", updateUser);
router.delete("/:id", deleteUser);
router.post("/avatar", authMiddleware, upload.single("avatar"), updateAvatar);
router.patch("/username", authMiddleware, updateUsername); // Đổi username riêng
router.patch("/me/status", authMiddleware, updateOnlineStatus); // Update online status
router.post("/online-status", authMiddleware, getOnlineUsers); // Get online status for multiple users
router.get("/:id", getUserById);

// Cập nhật hồ sơ của chính mình (không cần truyền ObjectId)
const updateSelf = async (req: any, res: any) => {
  const selfId = (req as any).user?.sub;
  if(!selfId || !mongoose.isValidObjectId(selfId)) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const { name, avatar, username } = req.body;
  const update: any = {};
  if (typeof name === "string") update.name = name.trim();
  if (typeof avatar === "string") update.avatar = avatar.trim();
  if (typeof username === "string") {
    // Cho phép gửi kèm username từ UI nhưng không chặn cập nhật nếu format sai
    const candidateRaw = username.trim().toLowerCase().replace(/^@+/, "");
    if (candidateRaw) {
      if (/^[a-z0-9.]{3,50}$/.test(candidateRaw)) {
        const exists = await UserModel.findOne({ username: candidateRaw, _id: { $ne: selfId } });
        if (exists) {
          return res.status(409).json({ message: "Username already taken" });
        }
        update.username = candidateRaw;
      }
      // else: bỏ qua username không hợp lệ, tiếp tục cập nhật các field khác (vd. avatar)
    }
  }

  const user = await UserModel.findByIdAndUpdate(selfId, update, { new: true }).select("-passwordHash");
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  return res.json(user);
};

router.patch("/me", authMiddleware, updateSelf);
router.put("/me", authMiddleware, updateSelf);

router.patch("/:userId", authMiddleware, requireSelfOrRoles("userId", "admin", "manager"), async (req, res) => {
  const { userId } = req.params;
  if(!mongoose.isValidObjectId(userId)) {
    return res.status(400).json({ message: "Invalid user id" });
  }
  const {name , avatar, username} = req.body;
  const update : any = {};
    if (typeof name === "string") update.name = name.trim();
  if (typeof avatar === "string") update.avatar = avatar.trim();
  if (typeof username === "string") {
    const candidate = username.trim().toLowerCase();
    if (candidate) {
      if (!/^[a-z0-9.]{3,50}$/.test(candidate)) {
        return res.status(400).json({ message: "Invalid username. Use 3-50 chars: a-z, 0-9, ." });
      }
      const exists = await UserModel.findOne({ username: candidate, _id: { $ne: userId } });
      if (exists) {
        return res.status(409).json({ message: "Username already taken" });
      }
      update.username = candidate;
    }
  }

  const user = await UserModel.findByIdAndUpdate(userId, update, { new: true }).select("-passwordHash");
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
   return res.json(user);

});

export default router;

