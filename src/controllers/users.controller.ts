import { Request, Response } from "express";
import { NextFunction } from "express";
import { UserModel } from "../models/user.model";
import { buildUserFilter } from "../utils/query";
import { parsePagination } from "../utils/query";
import mongoose from "mongoose";

// list user 
export const listUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { page, limit, sort } = parsePagination(req.query);
    const filter = buildUserFilter(req.query);
    const [items, total] = await Promise.all([
      UserModel.find(filter).sort(sort as any).skip((page - 1) * limit).limit(limit).lean().select("name email createdAt"),
      UserModel.countDocuments(filter),
    ]);
    const totalPages = Math.max(1, Math.ceil(total / limit));
       res.json({
      page, limit, total, totalPages,
      hasPrev: page > 1,
      hasNext: page < totalPages,
      items,
    });
  } catch (error) {
    next(error);
  }
};


// get all
export const getAllUsers = async (_req: Request, res: Response) => {
    const users = await UserModel.find().lean();
    res.json(users);
};

/** GET /users/:id */
export const getUserById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id ?? "")) {
      return res.status(400).json({ error: "Invalid user id" });
    }
    const user = await UserModel.findById(id).lean();
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user);
  } catch (err) {
    next(err);
  }
};
/** POST /users */
export const createUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, username } = req.body;
    if (typeof name !== "string" || name.trim().length < 2)
      return res.status(400).json({ error: "name is required (≥2 chars)" });
    if (typeof email !== "string" || !email.includes("@"))
      return res.status(400).json({ error: "valid email is required" });

    const payload: any = { name: name.trim(), email: email.trim() };
    if (typeof username === "string" && username.trim()) {
      const candidate = username.trim().toLowerCase();
      if (!/^[a-z0-9.]{3,50}$/.test(candidate)) {
        return res.status(400).json({ error: "Invalid username. Use 3-50 chars: a-z, 0-9, ." });
      }
      const exists = await UserModel.findOne({ username: candidate }).lean();
      if (exists) return res.status(409).json({ error: "username already exists" });
      payload.username = candidate;
    }

    const user = await UserModel.create(payload);
    res.status(201).json(user);
  } catch (err: any) {
    if (err?.code === 11000) return res.status(409).json({ error: "email already exists" });
    if (err?.name === "ValidationError") return res.status(400).json({ error: err.message });
    next(err);
  }
};


/** PUT /users/:id */
export const updateUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id ?? "")) return res.status(400).json({ error: "Invalid user id" });

    const payload: any = {};
    if (req.body.name)  payload.name  = req.body.name;
    if (req.body.email) payload.email = req.body.email;
    if (typeof req.body.username === "string") {
      const candidate = req.body.username.trim().toLowerCase();
      if (candidate) {
        if (!/^[a-z0-9.]{3,50}$/.test(candidate)) {
          return res.status(400).json({ error: "Invalid username. Use 3-50 chars: a-z, 0-9, ." });
        }
        const exists = await UserModel.findOne({ username: candidate, _id: { $ne: id } }).lean();
        if (exists) return res.status(409).json({ error: "username already exists" });
        payload.username = candidate;
      } else {
        payload.username = undefined; // keep as is if empty
      }
    }

    const updated = await UserModel.findByIdAndUpdate(id, payload, { new: true, runValidators: true }).lean();
    if (!updated) return res.status(404).json({ error: "User not found" });
    res.json(updated);
  } catch (err: any) {
    if (err?.code === 11000) return res.status(409).json({ error: "email already exists" });
    if (err?.name === "ValidationError") return res.status(400).json({ error: err.message });
    next(err);
  }
};

/** DELETE /users/:id */
export const deleteUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id ?? "")) return res.status(400).json({ error: "Invalid user id" });
    const deleted = await UserModel.findByIdAndDelete(id).lean();
    if (!deleted) return res.status(404).json({ error: "User not found" });
    res.json({ message: "User deleted", user: deleted });
  } catch (err) {
    next(err);
  }
};
/** GET /users/feed?limit=10&cursor=<ISO date> */
export const feedUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = Math.min(parseInt(String(req.query.limit || 10), 10), 100);
    const cursor = req.query.cursor ? new Date(String(req.query.cursor)) : null;

    const filter: any = cursor ? { createdAt: { $lt: cursor } } : {};
    const items = await UserModel.find(filter)
      .sort({ createdAt: -1 })   // newest first
      .limit(limit + 1)          // lấy dư 1 để biết còn trang nữa không
      .lean()
      .select("name email createdAt");

    const hasNext = items.length > limit;
    const result = hasNext ? items.slice(0, limit) : items;
    const last = result[result.length - 1];
    const nextCursor = hasNext && last ? last.createdAt : null;

    res.json({ limit, hasNext, nextCursor, items: result });
  } catch (err) {
    next(err);
  }
};

// upload avatar
export const updateAvatar = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if(!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }
    const userId = (req as any).user?.sub; // lấy từ JWT payload ở authMiddleware
    const avatarPath = `/uploads/${req.file.filename}`;
        await UserModel.findByIdAndUpdate(userId, { avatar: avatarPath }, { new: true });

 return res.json({
      message: "Avatar uploaded successfully",
      avatar: avatarPath,
    });
  } catch (err) {
    next(err);
  }
};




// Đổi username - endpoint riêng cho cài đặt cá nhân
export const updateUsername = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user?.sub;
    const { username } = req.body;
    
    if (!username || typeof username !== "string" || username.trim().length === 0) {
      return res.status(400).json({ error: "Username is required" });
    }
    
    const candidate = username.trim().toLowerCase();
    const usernamePattern = /^[a-z0-9.]{3,50}$/;
    
    if (!usernamePattern.test(candidate)) {
      return res.status(400).json({ 
        error: "Invalid username format. Use 3-50 characters: lowercase letters, numbers, and dots only" 
      });
    }

    
    // Kiểm tra username đã tồn tại chưa (trừ user hiện tại)
    const existingUser = await UserModel.findOne({ 
      username: candidate, 
      _id: { $ne: userId } 
    });
    
    if (existingUser) {
      return res.status(409).json({ error: "Username is already taken" });
    }
    
    const updatedUser = await UserModel.findByIdAndUpdate(
      userId, 
      { username: candidate }, 
      { new: true }
    ).select("-passwordHash");
    
    if (!updatedUser) {
      return res.status(404).json({ error: "User not found" });
    }
    
    res.json({
      message: "Username updated successfully",
      user: updatedUser
    });
  } catch (err) {
    next(err);
  }
};

// Tìm kiếm users theo tên, email, hoặc username
export const searchUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;
    const currentUserId = (req as any).user?.sub;
    
    console.log('Search request:', { q, page, limit, currentUserId });
    console.log('User from auth:', (req as any).user);
    
    // Debug: Check if current user exists
    if (currentUserId) {
      const currentUser = await UserModel.findById(currentUserId).select('name email username').lean();
      console.log('Current user in database:', currentUser);
    }
    
    if (!q || typeof q !== 'string' || q.trim().length === 0) {
      return res.status(400).json({ error: "Search query is required" });
    }
    
    const searchQuery = q.trim();
    const pageNum = Math.max(1, parseInt(String(page), 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(String(limit), 10)));
    const skip = (pageNum - 1) * limitNum;
    
    // Tìm kiếm trong các trường name, email, và username
    const searchFilter = {
      _id: { $ne: currentUserId }, // Loại trừ user hiện tại
      $or: [
        { name: { $regex: searchQuery, $options: 'i' } },
        { email: { $regex: searchQuery, $options: 'i' } },
        { username: { $regex: searchQuery, $options: 'i' } }
      ]
    };
    
    console.log('Search filter:', JSON.stringify(searchFilter, null, 2));
    
    // Debug: Check if there are any users with similar emails
    const debugUsers = await UserModel.find({ email: { $regex: 'titrucly', $options: 'i' } }).select('name email username').lean();
    console.log('Users with similar email:', debugUsers);
    
    const [users, total] = await Promise.all([
      UserModel.find(searchFilter)
        .select('name email username avatar')
        .sort({ name: 1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      UserModel.countDocuments(searchFilter)
    ]);
    
    console.log('Search results:', { users, total });
    
    const totalPages = Math.ceil(total / limitNum);
    
    res.json({
      users,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages,
        hasNext: pageNum < totalPages,
        hasPrev: pageNum > 1
      }
    });
  } catch (error) {
    next(error);
  }
};

// User Controller - Update Online Status
export const updateOnlineStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user?.sub;
    const { status } = req.body;

    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (!status || !["online", "offline", "away"].includes(status)) {
      return res.status(400).json({ error: "Invalid status. Must be 'online', 'offline', or 'away'" });
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const updatedUser = await UserModel.findByIdAndUpdate(
      userId,
      { 
        onlineStatus: status,
        lastSeen: status === "offline" ? new Date() : user.lastSeen
      },
      { new: true }
    ).select("-passwordHash");

    // Broadcast status update to friends/conversation members via socket
    const { getGlobalIO } = await import("../socket/global");
    const io = getGlobalIO();
    if (io) {
      // Broadcast to all users (can be optimized to only broadcast to friends/conversation members)
      io.emit("user:status", {
        userId,
        status: updatedUser!.onlineStatus,
        lastSeen: updatedUser!.lastSeen
      });
    }

    res.json({ user: updatedUser, status: updatedUser!.onlineStatus, lastSeen: updatedUser!.lastSeen });
  } catch (error) {
    next(error);
  }
};

// User Controller - Get Online Users
export const getOnlineUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userIds } = req.body;

    if (!userIds || !Array.isArray(userIds)) {
      return res.status(400).json({ error: "User IDs array is required" });
    }

    // Get all users (online and offline) with their status
    const allUsers = await UserModel.find({
      _id: { $in: userIds }
    }).select("_id name avatar onlineStatus lastSeen");

    const statusMap: { [key: string]: { onlineStatus: string; lastSeen?: Date } } = {};
    allUsers.forEach(user => {
      const key = String((user as any)._id);
      statusMap[key] = {
        onlineStatus: user.onlineStatus || "offline",
      };
      if (user.lastSeen) {
        statusMap[key].lastSeen = user.lastSeen;
      }
    });

    res.json({ statusMap });
  } catch (error) {
    next(error);
  }
};