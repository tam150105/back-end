"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getOnlineUsers = exports.updateOnlineStatus = exports.searchUsers = exports.updateUsername = exports.updateAvatar = exports.feedUsers = exports.deleteUser = exports.updateUser = exports.createUser = exports.getUserById = exports.getAllUsers = exports.listUsers = void 0;
const user_model_1 = require("../models/user.model");
const query_1 = require("../utils/query");
const query_2 = require("../utils/query");
const mongoose_1 = __importDefault(require("mongoose"));
// list user 
const listUsers = async (req, res, next) => {
    try {
        const { page, limit, sort } = (0, query_2.parsePagination)(req.query);
        const filter = (0, query_1.buildUserFilter)(req.query);
        const [items, total] = await Promise.all([
            user_model_1.UserModel.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean().select("name email createdAt"),
            user_model_1.UserModel.countDocuments(filter),
        ]);
        const totalPages = Math.max(1, Math.ceil(total / limit));
        res.json({
            page, limit, total, totalPages,
            hasPrev: page > 1,
            hasNext: page < totalPages,
            items,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.listUsers = listUsers;
// get all
const getAllUsers = async (_req, res) => {
    const users = await user_model_1.UserModel.find().lean();
    res.json(users);
};
exports.getAllUsers = getAllUsers;
/** GET /users/:id */
const getUserById = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose_1.default.Types.ObjectId.isValid(id ?? "")) {
            return res.status(400).json({ error: "Invalid user id" });
        }
        const user = await user_model_1.UserModel.findById(id).lean();
        if (!user)
            return res.status(404).json({ error: "User not found" });
        res.json(user);
    }
    catch (err) {
        next(err);
    }
};
exports.getUserById = getUserById;
/** POST /users */
const createUser = async (req, res, next) => {
    try {
        const { name, email, username } = req.body;
        if (typeof name !== "string" || name.trim().length < 2)
            return res.status(400).json({ error: "name is required (≥2 chars)" });
        if (typeof email !== "string" || !email.includes("@"))
            return res.status(400).json({ error: "valid email is required" });
        const payload = { name: name.trim(), email: email.trim() };
        if (typeof username === "string" && username.trim()) {
            const candidate = username.trim().toLowerCase();
            if (!/^[a-z0-9.]{3,50}$/.test(candidate)) {
                return res.status(400).json({ error: "Invalid username. Use 3-50 chars: a-z, 0-9, ." });
            }
            const exists = await user_model_1.UserModel.findOne({ username: candidate }).lean();
            if (exists)
                return res.status(409).json({ error: "username already exists" });
            payload.username = candidate;
        }
        const user = await user_model_1.UserModel.create(payload);
        res.status(201).json(user);
    }
    catch (err) {
        if (err?.code === 11000)
            return res.status(409).json({ error: "email already exists" });
        if (err?.name === "ValidationError")
            return res.status(400).json({ error: err.message });
        next(err);
    }
};
exports.createUser = createUser;
/** PUT /users/:id */
const updateUser = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose_1.default.Types.ObjectId.isValid(id ?? ""))
            return res.status(400).json({ error: "Invalid user id" });
        const payload = {};
        if (req.body.name)
            payload.name = req.body.name;
        if (req.body.email)
            payload.email = req.body.email;
        if (typeof req.body.username === "string") {
            const candidate = req.body.username.trim().toLowerCase();
            if (candidate) {
                if (!/^[a-z0-9.]{3,50}$/.test(candidate)) {
                    return res.status(400).json({ error: "Invalid username. Use 3-50 chars: a-z, 0-9, ." });
                }
                const exists = await user_model_1.UserModel.findOne({ username: candidate, _id: { $ne: id } }).lean();
                if (exists)
                    return res.status(409).json({ error: "username already exists" });
                payload.username = candidate;
            }
            else {
                payload.username = undefined; // keep as is if empty
            }
        }
        const updated = await user_model_1.UserModel.findByIdAndUpdate(id, payload, { new: true, runValidators: true }).lean();
        if (!updated)
            return res.status(404).json({ error: "User not found" });
        res.json(updated);
    }
    catch (err) {
        if (err?.code === 11000)
            return res.status(409).json({ error: "email already exists" });
        if (err?.name === "ValidationError")
            return res.status(400).json({ error: err.message });
        next(err);
    }
};
exports.updateUser = updateUser;
/** DELETE /users/:id */
const deleteUser = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose_1.default.Types.ObjectId.isValid(id ?? ""))
            return res.status(400).json({ error: "Invalid user id" });
        const deleted = await user_model_1.UserModel.findByIdAndDelete(id).lean();
        if (!deleted)
            return res.status(404).json({ error: "User not found" });
        res.json({ message: "User deleted", user: deleted });
    }
    catch (err) {
        next(err);
    }
};
exports.deleteUser = deleteUser;
/** GET /users/feed?limit=10&cursor=<ISO date> */
const feedUsers = async (req, res, next) => {
    try {
        const limit = Math.min(parseInt(String(req.query.limit || 10), 10), 100);
        const cursor = req.query.cursor ? new Date(String(req.query.cursor)) : null;
        const filter = cursor ? { createdAt: { $lt: cursor } } : {};
        const items = await user_model_1.UserModel.find(filter)
            .sort({ createdAt: -1 }) // newest first
            .limit(limit + 1) // lấy dư 1 để biết còn trang nữa không
            .lean()
            .select("name email createdAt");
        const hasNext = items.length > limit;
        const result = hasNext ? items.slice(0, limit) : items;
        const last = result[result.length - 1];
        const nextCursor = hasNext && last ? last.createdAt : null;
        res.json({ limit, hasNext, nextCursor, items: result });
    }
    catch (err) {
        next(err);
    }
};
exports.feedUsers = feedUsers;
// upload avatar
const updateAvatar = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }
        const userId = req.user?.sub; // lấy từ JWT payload ở authMiddleware
        const avatarPath = `/uploads/${req.file.filename}`;
        await user_model_1.UserModel.findByIdAndUpdate(userId, { avatar: avatarPath }, { new: true });
        return res.json({
            message: "Avatar uploaded successfully",
            avatar: avatarPath,
        });
    }
    catch (err) {
        next(err);
    }
};
exports.updateAvatar = updateAvatar;
// Đổi username - endpoint riêng cho cài đặt cá nhân
const updateUsername = async (req, res, next) => {
    try {
        const userId = req.user?.sub;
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
        const existingUser = await user_model_1.UserModel.findOne({
            username: candidate,
            _id: { $ne: userId }
        });
        if (existingUser) {
            return res.status(409).json({ error: "Username is already taken" });
        }
        const updatedUser = await user_model_1.UserModel.findByIdAndUpdate(userId, { username: candidate }, { new: true }).select("-passwordHash");
        if (!updatedUser) {
            return res.status(404).json({ error: "User not found" });
        }
        res.json({
            message: "Username updated successfully",
            user: updatedUser
        });
    }
    catch (err) {
        next(err);
    }
};
exports.updateUsername = updateUsername;
// Tìm kiếm users theo tên, email, hoặc username
const searchUsers = async (req, res, next) => {
    try {
        const { q, page = 1, limit = 20 } = req.query;
        const currentUserId = req.user?.sub;
        console.log('Search request:', { q, page, limit, currentUserId });
        console.log('User from auth:', req.user);
        // Debug: Check if current user exists
        if (currentUserId) {
            const currentUser = await user_model_1.UserModel.findById(currentUserId).select('name email username').lean();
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
        const debugUsers = await user_model_1.UserModel.find({ email: { $regex: 'titrucly', $options: 'i' } }).select('name email username').lean();
        console.log('Users with similar email:', debugUsers);
        const [users, total] = await Promise.all([
            user_model_1.UserModel.find(searchFilter)
                .select('name email username avatar')
                .sort({ name: 1 })
                .skip(skip)
                .limit(limitNum)
                .lean(),
            user_model_1.UserModel.countDocuments(searchFilter)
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
    }
    catch (error) {
        next(error);
    }
};
exports.searchUsers = searchUsers;
// User Controller - Update Online Status
const updateOnlineStatus = async (req, res, next) => {
    try {
        const userId = req.user?.sub;
        const { status } = req.body;
        if (!userId) {
            return res.status(401).json({ error: "Unauthorized" });
        }
        if (!status || !["online", "offline", "away"].includes(status)) {
            return res.status(400).json({ error: "Invalid status. Must be 'online', 'offline', or 'away'" });
        }
        const user = await user_model_1.UserModel.findById(userId);
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }
        const updatedUser = await user_model_1.UserModel.findByIdAndUpdate(userId, {
            onlineStatus: status,
            lastSeen: status === "offline" ? new Date() : user.lastSeen
        }, { new: true }).select("-passwordHash");
        // Broadcast status update to friends/conversation members via socket
        const { getGlobalIO } = await Promise.resolve().then(() => __importStar(require("../socket/global")));
        const io = getGlobalIO();
        if (io) {
            // Broadcast to all users (can be optimized to only broadcast to friends/conversation members)
            io.emit("user:status", {
                userId,
                status: updatedUser.onlineStatus,
                lastSeen: updatedUser.lastSeen
            });
        }
        res.json({ user: updatedUser, status: updatedUser.onlineStatus, lastSeen: updatedUser.lastSeen });
    }
    catch (error) {
        next(error);
    }
};
exports.updateOnlineStatus = updateOnlineStatus;
// User Controller - Get Online Users
const getOnlineUsers = async (req, res, next) => {
    try {
        const { userIds } = req.body;
        if (!userIds || !Array.isArray(userIds)) {
            return res.status(400).json({ error: "User IDs array is required" });
        }
        // Get all users (online and offline) with their status
        const allUsers = await user_model_1.UserModel.find({
            _id: { $in: userIds }
        }).select("_id name avatar onlineStatus lastSeen");
        const statusMap = {};
        allUsers.forEach(user => {
            const key = String(user._id);
            statusMap[key] = {
                onlineStatus: user.onlineStatus || "offline",
            };
            if (user.lastSeen) {
                statusMap[key].lastSeen = user.lastSeen;
            }
        });
        res.json({ statusMap });
    }
    catch (error) {
        next(error);
    }
};
exports.getOnlineUsers = getOnlineUsers;
//# sourceMappingURL=users.controller.js.map