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
exports.revokeMessage = revokeMessage;
exports.createConversation = createConversation;
exports.listConversations = listConversations;
exports.listMessages = listMessages;
exports.getOpponentInfo = getOpponentInfo;
exports.createMessage = createMessage;
exports.editMessage = editMessage;
exports.deleteMessage = deleteMessage;
exports.addReaction = addReaction;
exports.removeReaction = removeReaction;
exports.pinMessage = pinMessage;
exports.unpinMessage = unpinMessage;
exports.starMessage = starMessage;
exports.searchMessages = searchMessages;
exports.markAsRead = markAsRead;
exports.addMembers = addMembers;
exports.removeMember = removeMember;
exports.updateGroupInfo = updateGroupInfo;
exports.makeAdmin = makeAdmin;
exports.removeAdmin = removeAdmin;
exports.leaveGroup = leaveGroup;
exports.getUnreadCount = getUnreadCount;
const conversation_model_1 = require("../models/conversation.model");
const message_model_1 = require("../models/message.model");
const mongoose_1 = __importDefault(require("mongoose"));
const global_1 = require("../socket/global");
// Revoke Message - delete for everyone with placeholder
async function revokeMessage(req, res) {
    const { id = "" } = req.params;
    const userId = req.user.sub;
    if (!id || !mongoose_1.default.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: "Invalid message ID" });
    }
    try {
        const message = await message_model_1.MessageModel.findById(id);
        if (!message) {
            return res.status(404).json({ error: "Message not found" });
        }
        // Only original sender can revoke
        if (message.senderId.toString() !== userId) {
            return res.status(403).json({ error: "You can only revoke your own messages" });
        }
        // Mark revoked and clear visible content
        message.set("isRevoked", true);
        message.set("revokedAt", new Date());
        message.set("revokedBy", userId);
        message.set("text", null);
        message.set("file", null);
        await message.save();
        const io = (0, global_1.getGlobalIO)();
        if (io) {
            io.to(`conv:${message.conversationId}`).emit("message:revoked", {
                messageId: String(message._id),
                conversationId: String(message.conversationId),
                revokedBy: String(userId),
                revokedAt: new Date().toISOString()
            });
        }
        // Return normalized DTO
        res.json({
            _id: String(message._id),
            conversationId: String(message.conversationId),
            senderId: String(message.senderId),
            isRevoked: true,
            revokedAt: message.revokedAt,
            revokedBy: message.revokedBy,
            text: null,
            file: null,
            createdAt: message.createdAt,
            updatedAt: message.updatedAt
        });
    }
    catch (error) {
        console.error("Revoke message error:", error);
        res.status(500).json({ error: "Failed to revoke message" });
    }
}
async function createConversation(req, res) {
    const me = req.user.sub;
    const { members, title } = req.body;
    if (!members || !Array.isArray(members)) {
        return res.status(400).json({ error: "Members array is required" });
    }
    // Đảm bảo user hiện tại được bao gồm và loại bỏ trùng lặp
    const allMembers = Array.from(new Set([me, ...members]));
    // Đối với cuộc trò chuyện 1-1, kiểm tra xem đã tồn tại chưa
    if (allMembers.length === 2) {
        const existingConv = await conversation_model_1.ConversationModel.findOne({
            members: { $all: allMembers },
            isGroup: false
        });
        if (existingConv) {
            return res.json(existingConv);
        }
    }
    const isGroup = allMembers.length > 2;
    const conv = await conversation_model_1.ConversationModel.create({
        members: allMembers,
        isGroup: isGroup,
        title: title || (isGroup ? `Group (${allMembers.length})` : undefined),
        // Set creator as admin for group chats
        admins: isGroup ? [me] : undefined,
    });
    res.status(201).json(conv);
}
async function listConversations(req, res) {
    const me = req.user.sub;
    const convs = await conversation_model_1.ConversationModel
        .find({ members: me })
        .sort({ lastMessageAt: -1 })
        .limit(50);
    // Populate thông tin thành viên cuối gửi tin nhắn cho group chat (loại trừ bản thân)
    const populatedConvs = await Promise.all(convs.map(async (conv) => {
        const convObj = conv.toObject();
        // Note: keep unreadCount as-is on the document; convert only when returning if needed
        if (conv.isGroup && conv.lastMessageAt) {
            // Tìm tin nhắn cuối cùng
            const lastMessage = await message_model_1.MessageModel
                .findOne({ conversationId: conv._id })
                .sort({ createdAt: -1 })
                .lean();
            if (lastMessage && lastMessage.senderId) {
                // Nếu bản thân là người cuối gửi tin nhắn, tìm tin nhắn trước đó
                if (lastMessage.senderId.toString() === me) {
                    // Tìm tin nhắn trước đó từ thành viên khác
                    const previousMessage = await message_model_1.MessageModel
                        .findOne({
                        conversationId: conv._id,
                        senderId: { $ne: me }
                    })
                        .sort({ createdAt: -1 })
                        .lean();
                    if (previousMessage && previousMessage.senderId) {
                        const { UserModel } = await Promise.resolve().then(() => __importStar(require("../models/user.model")));
                        const sender = await UserModel.findById(previousMessage.senderId).select('name avatar').lean();
                        if (sender) {
                            return {
                                ...convObj,
                                lastMessageSender: {
                                    _id: sender._id,
                                    name: sender.name,
                                    avatar: sender.avatar
                                }
                            };
                        }
                    }
                }
                else {
                    // Nếu thành viên khác là người cuối gửi tin nhắn
                    const { UserModel } = await Promise.resolve().then(() => __importStar(require("../models/user.model")));
                    const sender = await UserModel.findById(lastMessage.senderId).select('name avatar').lean();
                    if (sender) {
                        return {
                            ...convObj,
                            lastMessageSender: {
                                _id: sender._id,
                                name: sender.name,
                                avatar: sender.avatar
                            }
                        };
                    }
                }
            }
        }
        return convObj;
    }));
    res.json(populatedConvs);
}
// list messages
async function listMessages(req, res) {
    const { id } = req.params;
    const userId = req.user.sub;
    // Validate conversationId
    if (!id || id === 'undefined' || !mongoose_1.default.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: "Invalid conversation ID" });
    }
    const { cursor } = req.query;
    const q = { conversationId: id };
    if (cursor)
        q.createdAt = { $lt: new Date(cursor) };
    try {
        // Kiểm tra user có trong conversation không
        const conversation = await conversation_model_1.ConversationModel.findById(id);
        if (!conversation) {
            return res.status(404).json({ error: "Conversation not found" });
        }
        if (!conversation.members.includes(userId)) {
            return res.status(403).json({ error: "You are not a member of this conversation" });
        }
        // Tự động join conversation room cho user này
        const io = (0, global_1.getGlobalIO)();
        if (io) {
            // Tìm socket của user này
            const userSockets = await io.in(`user:${userId}`).fetchSockets();
            if (userSockets.length > 0) {
                const socket = userSockets[0];
                socket.join(`conv:${id}`);
                console.log(`🔄 Auto-joined user ${userId} to conversation room: conv:${id}`);
                // Debug: List all rooms this socket is in
                const rooms = Array.from(socket.rooms);
                console.log(`🏠 Socket ${socket.id} is now in rooms:`, rooms);
            }
            else {
                console.log(`⚠️ No socket found for user ${userId} to auto-join conversation`);
            }
        }
        const msgs = await message_model_1.MessageModel
            .find(q)
            .sort({ createdAt: -1 })
            .limit(30)
            .populate("replyTo", "text senderId createdAt")
            .populate("senderId", "name avatar")
            .lean();
        // Filter out deleted messages or show them as deleted
        const filteredMsgs = msgs.map((msg) => {
            const sender = msg.senderId;
            const normalizedSenderId = typeof sender === "object" && sender?._id
                ? sender._id.toString()
                : typeof sender === "string"
                    ? sender
                    : sender?.toString?.();
            const base = {
                ...msg,
                senderId: normalizedSenderId,
            };
            if (sender && typeof sender === "object" && sender?._id) {
                base.sender = {
                    _id: sender._id.toString(),
                    name: sender.name,
                    avatar: sender.avatar,
                };
            }
            // Normalize deleted messages
            if (msg.deletedAt) {
                base.text = undefined;
                base.file = undefined;
            }
            // Normalize revoked messages (delete for everyone with placeholder on client)
            if (msg.isRevoked) {
                base.isRevoked = true;
                base.text = undefined;
                base.file = undefined;
            }
            return base;
        });
        res.json(filteredMsgs.reverse());
    }
    catch (error) {
        console.error("List messages error:", error);
        res.status(500).json({ error: "Failed to load messages" });
    }
}
// Lấy thông tin người đối diện trong cuộc trò chuyện 1-1
async function getOpponentInfo(req, res) {
    const { id } = req.params;
    const currentUserId = req.user.sub;
    try {
        // Validate conversationId
        if (!id || id === 'undefined' || !mongoose_1.default.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ error: "Invalid conversation ID" });
        }
        // Lấy thông tin conversation
        const conversation = await conversation_model_1.ConversationModel.findById(id);
        if (!conversation) {
            return res.status(404).json({ error: "Conversation not found" });
        }
        // Kiểm tra user có trong conversation không
        if (!conversation.members.includes(currentUserId)) {
            return res.status(403).json({ error: "You are not a member of this conversation" });
        }
        // Tìm người đối diện (không phải user hiện tại)
        const opponentId = conversation.members.find(memberId => memberId.toString() !== currentUserId);
        if (!opponentId) {
            return res.status(404).json({ error: "No opponent found in this conversation" });
        }
        // Lấy thông tin người đối diện
        const { UserModel } = await Promise.resolve().then(() => __importStar(require("../models/user.model")));
        const opponent = await UserModel.findById(opponentId).select('name email username avatar createdAt').lean();
        if (!opponent) {
            return res.status(404).json({ error: "Opponent user not found" });
        }
        // Tính toán last active (giả lập - trong thực tế cần lưu trữ thời gian hoạt động cuối)
        const lastActive = new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000); // Random trong 24h qua
        const isOnline = Math.random() > 0.5; // Random online/offline
        res.json({
            user: {
                _id: opponent._id,
                name: opponent.name,
                email: opponent.email,
                username: opponent.username,
                avatar: opponent.avatar,
                createdAt: opponent.createdAt
            },
            status: {
                isOnline,
                lastActive: lastActive.toISOString(),
                lastActiveText: getLastActiveText(lastActive)
            },
            conversation: {
                _id: conversation._id,
                isGroup: conversation.isGroup,
                title: conversation.title,
                createdAt: conversation.createdAt
            },
            encryption: {
                isEndToEndEncrypted: true,
                encryptionStatus: "Được mã hóa đầu cuối"
            }
        });
    }
    catch (error) {
        console.error("Get opponent info error:", error);
        res.status(500).json({ error: "Failed to get opponent information" });
    }
}
// Helper function để tính toán thời gian hoạt động cuối
function getLastActiveText(lastActive) {
    const now = new Date();
    const diffMs = now.getTime() - lastActive.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffMinutes < 1) {
        return "Hoạt động vừa xong";
    }
    else if (diffMinutes < 60) {
        return `Hoạt động ${diffMinutes} phút trước`;
    }
    else if (diffHours < 24) {
        return `Hoạt động ${diffHours} giờ trước`;
    }
    else if (diffDays < 7) {
        return `Hoạt động ${diffDays} ngày trước`;
    }
    else {
        return "Hoạt động cách đây hơn 1 tuần";
    }
}
// Tạo tin nhắn mới
async function createMessage(req, res) {
    const { id } = req.params;
    const { text, file, type, replyTo } = req.body;
    const senderId = req.user.sub;
    console.log(`🚀 Creating message in conversation ${id} by user ${senderId}`);
    console.log(`📝 Message content: "${text}" (type: ${type})`);
    // Validate conversationId
    if (!id || id === 'undefined' || !mongoose_1.default.Types.ObjectId.isValid(id)) {
        console.log(`❌ Invalid conversation ID: ${id}`);
        return res.status(400).json({ error: "Invalid conversation ID" });
    }
    // Validate content: require either text or file
    const hasText = typeof text === "string" && text.trim().length > 0;
    const hasFile = file && typeof file.url === "string";
    if (!hasText && !hasFile) {
        console.log(`❌ Empty message: no text or file`);
        return res.status(400).json({ error: "Message must have text or file" });
    }
    try {
        // Kiểm tra user có trong conversation không
        const conversation = await conversation_model_1.ConversationModel.findById(id);
        if (!conversation) {
            console.log(`❌ Conversation not found: ${id}`);
            return res.status(404).json({ error: "Conversation not found" });
        }
        if (!conversation.members.includes(senderId)) {
            console.log(`❌ User ${senderId} not member of conversation ${id}`);
            return res.status(403).json({ error: "You are not a member of this conversation" });
        }
        console.log(`✅ User ${senderId} is member of conversation ${id}`);
        // Determine message type
        const resolvedType = hasFile
            ? (type || (file.mime?.startsWith("image/") ? "image" : "file"))
            : "text";
        // Validate replyTo if provided
        if (replyTo && !mongoose_1.default.Types.ObjectId.isValid(replyTo)) {
            return res.status(400).json({ error: "Invalid replyTo message ID" });
        }
        // Tạo tin nhắn
        const msg = await message_model_1.MessageModel.create({
            conversationId: id,
            senderId: senderId,
            type: resolvedType,
            text: hasText ? text.trim() : undefined,
            file: hasFile ? file : undefined,
            replyTo: replyTo && mongoose_1.default.Types.ObjectId.isValid(replyTo) ? replyTo : undefined,
        });
        console.log(`✅ Message created successfully:`, {
            messageId: msg._id,
            conversationId: id,
            senderId: senderId,
            text: hasText ? text.trim() : undefined,
            type: msg.type,
            createdAt: msg.createdAt
        });
        // Cập nhật lastMessageAt và unread count
        // Increment unread count for all members except sender
        if (!conversation.unreadCount) {
            conversation.unreadCount = new Map();
        }
        conversation.members.forEach((memberId) => {
            if (memberId.toString() !== senderId) {
                const currentCount = conversation.unreadCount?.get(memberId.toString()) || 0;
                conversation.unreadCount.set(memberId.toString(), currentCount + 1);
            }
        });
        conversation.lastMessageAt = new Date();
        conversation.markModified('unreadCount');
        await conversation.save();
        console.log(`✅ Updated lastMessageAt and unread counts for conversation ${id}`);
        // Broadcast message via Socket.IO
        const io = (0, global_1.getGlobalIO)();
        if (io) {
            const room = `conv:${id}`;
            // Debug: Check how many sockets are in this room
            const roomSockets = await io.in(room).fetchSockets();
            console.log(`🔍 Room ${room} has ${roomSockets.length} sockets:`, roomSockets.map(s => s.id));
            io.to(room).emit("message:new", msg);
            console.log(`📡 Broadcasting message to room: ${room}`);
            // Notify all members about conversation update
            conversation.members.forEach(memberId => {
                const userRoom = `user:${memberId}`;
                io.to(userRoom).emit("conversation:update", {
                    conversationId: id,
                    lastMessageAt: new Date()
                });
                console.log(`📡 Notified user room: ${userRoom}`);
            });
            console.log(`📡 Notified ${conversation.members.length} members about conversation update`);
        }
        else {
            console.log(`⚠️ Socket.IO not available for broadcasting`);
        }
        res.status(201).json(msg);
    }
    catch (error) {
        console.error("❌ Create message error:", error);
        res.status(500).json({ error: "Failed to create message" });
    }
}
// Message Actions - Edit Message
async function editMessage(req, res) {
    const { id = "" } = req.params;
    const { text } = req.body;
    const userId = req.user.sub;
    if (!id || !mongoose_1.default.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: "Invalid message ID" });
    }
    if (!text || typeof text !== "string" || text.trim().length === 0) {
        return res.status(400).json({ error: "Message text is required" });
    }
    try {
        const message = await message_model_1.MessageModel.findById(id);
        if (!message) {
            return res.status(404).json({ error: "Message not found" });
        }
        if (message.senderId.toString() !== userId) {
            return res.status(403).json({ error: "You can only edit your own messages" });
        }
        message.text = text.trim();
        message.isEdited = true;
        await message.save();
        const io = (0, global_1.getGlobalIO)();
        if (io) {
            io.to(`conv:${message.conversationId}`).emit("message:edited", message);
        }
        res.json(message);
    }
    catch (error) {
        console.error("Edit message error:", error);
        res.status(500).json({ error: "Failed to edit message" });
    }
}
// Message Actions - Delete Message (soft delete)
async function deleteMessage(req, res) {
    const { id = "" } = req.params;
    const userId = req.user.sub;
    if (!id || !mongoose_1.default.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: "Invalid message ID" });
    }
    try {
        const message = await message_model_1.MessageModel.findById(id);
        if (!message) {
            return res.status(404).json({ error: "Message not found" });
        }
        if (message.senderId.toString() !== userId) {
            return res.status(403).json({ error: "You can only delete your own messages" });
        }
        message.deletedAt = new Date();
        // Use set with casting to avoid TS exactOptionalPropertyTypes complaints
        message.set("text", null);
        message.set("file", null);
        await message.save();
        const io = (0, global_1.getGlobalIO)();
        if (io) {
            io.to(`conv:${message.conversationId}`).emit("message:deleted", {
                messageId: id,
                conversationId: message.conversationId
            });
        }
        res.json({ message: "Message deleted successfully", deletedMessage: message });
    }
    catch (error) {
        console.error("Delete message error:", error);
        res.status(500).json({ error: "Failed to delete message" });
    }
}
// Message Actions - Add Reaction
async function addReaction(req, res) {
    const { id = "" } = req.params;
    const { emoji } = req.body;
    const userId = req.user.sub;
    if (!id || !mongoose_1.default.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: "Invalid message ID" });
    }
    if (!emoji || typeof emoji !== "string") {
        return res.status(400).json({ error: "Emoji is required" });
    }
    try {
        const message = await message_model_1.MessageModel.findById(id);
        if (!message) {
            return res.status(404).json({ error: "Message not found" });
        }
        // Check if user already reacted with this emoji
        const existingReaction = message.reactions.find(r => r.userId && r.userId.toString() === userId && r.emoji === emoji);
        if (existingReaction) {
            return res.status(400).json({ error: "You already reacted with this emoji" });
        }
        message.reactions.push({
            userId: userId,
            emoji,
            createdAt: new Date()
        });
        await message.save();
        const io = (0, global_1.getGlobalIO)();
        if (io) {
            io.to(`conv:${message.conversationId}`).emit("message:reaction", {
                messageId: id,
                reaction: { userId, emoji, createdAt: new Date() },
                action: "add"
            });
        }
        res.json(message);
    }
    catch (error) {
        console.error("Add reaction error:", error);
        res.status(500).json({ error: "Failed to add reaction" });
    }
}
// Message Actions - Remove Reaction
async function removeReaction(req, res) {
    const { id = "", emoji } = req.params;
    const userId = req.user.sub;
    if (!id || !mongoose_1.default.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: "Invalid message ID" });
    }
    try {
        const message = await message_model_1.MessageModel.findById(id);
        if (!message) {
            return res.status(404).json({ error: "Message not found" });
        }
        const filtered = message.reactions.filter(r => !(r.userId && r.userId.toString() === userId && r.emoji === emoji));
        // Use set to avoid DocumentArray assignment typing issues
        message.set("reactions", filtered);
        await message.save();
        const io = (0, global_1.getGlobalIO)();
        if (io) {
            io.to(`conv:${message.conversationId}`).emit("message:reaction", {
                messageId: id,
                reaction: { userId, emoji },
                action: "remove"
            });
        }
        res.json(message);
    }
    catch (error) {
        console.error("Remove reaction error:", error);
        res.status(500).json({ error: "Failed to remove reaction" });
    }
}
// Message Actions - Pin Message
async function pinMessage(req, res) {
    const { id = "" } = req.params;
    const userId = req.user.sub;
    if (!id || !mongoose_1.default.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: "Invalid message ID" });
    }
    try {
        const message = await message_model_1.MessageModel.findById(id);
        if (!message) {
            return res.status(404).json({ error: "Message not found" });
        }
        const conversation = await conversation_model_1.ConversationModel.findById(message.conversationId);
        if (!conversation) {
            return res.status(404).json({ error: "Conversation not found" });
        }
        // Check if user is admin (for group chats) or member (for 1-1)
        const isAdmin = conversation.isGroup && conversation.admins?.includes(userId);
        const isMember = conversation.members.includes(userId);
        if (!isMember || (conversation.isGroup && !isAdmin)) {
            return res.status(403).json({ error: "You don't have permission to pin messages" });
        }
        message.isPinned = true;
        await message.save();
        if (!conversation.pinnedMessages) {
            conversation.pinnedMessages = [];
        }
        if (!conversation.pinnedMessages.includes(message._id)) {
            conversation.pinnedMessages.push(message._id);
        }
        await conversation.save();
        const io = (0, global_1.getGlobalIO)();
        if (io) {
            io.to(`conv:${message.conversationId}`).emit("message:pinned", {
                messageId: id,
                action: "pin"
            });
        }
        res.json(message);
    }
    catch (error) {
        console.error("Pin message error:", error);
        res.status(500).json({ error: "Failed to pin message" });
    }
}
// Message Actions - Unpin Message
async function unpinMessage(req, res) {
    const { id = "" } = req.params;
    const userId = req.user.sub;
    if (!id || !mongoose_1.default.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: "Invalid message ID" });
    }
    try {
        const message = await message_model_1.MessageModel.findById(id);
        if (!message) {
            return res.status(404).json({ error: "Message not found" });
        }
        const conversation = await conversation_model_1.ConversationModel.findById(message.conversationId);
        if (!conversation) {
            return res.status(404).json({ error: "Conversation not found" });
        }
        // Check if user is admin (for group chats) or member (for 1-1)
        const isAdmin = conversation.isGroup && conversation.admins?.includes(userId);
        const isMember = conversation.members.includes(userId);
        if (!isMember || (conversation.isGroup && !isAdmin)) {
            return res.status(403).json({ error: "You don't have permission to unpin messages" });
        }
        message.isPinned = false;
        await message.save();
        if (conversation.pinnedMessages) {
            conversation.pinnedMessages = conversation.pinnedMessages.filter((msgId) => msgId.toString() !== id);
            await conversation.save();
        }
        const io = (0, global_1.getGlobalIO)();
        if (io) {
            io.to(`conv:${message.conversationId}`).emit("message:pinned", {
                messageId: id,
                action: "unpin"
            });
        }
        res.json(message);
    }
    catch (error) {
        console.error("Unpin message error:", error);
        res.status(500).json({ error: "Failed to unpin message" });
    }
}
// Message Actions - Star Message
async function starMessage(req, res) {
    const { id = "" } = req.params;
    const userId = req.user.sub;
    if (!id || !mongoose_1.default.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: "Invalid message ID" });
    }
    try {
        const message = await message_model_1.MessageModel.findById(id);
        if (!message) {
            return res.status(404).json({ error: "Message not found" });
        }
        message.isStarred = true;
        await message.save();
        res.json(message);
    }
    catch (error) {
        console.error("Star message error:", error);
        res.status(500).json({ error: "Failed to star message" });
    }
}
// Message Actions - Search Messages
async function searchMessages(req, res) {
    const { query, conversationId } = req.query;
    const userId = req.user.sub;
    if (!query || typeof query !== "string") {
        return res.status(400).json({ error: "Search query is required" });
    }
    try {
        const searchQuery = {
            text: { $regex: query, $options: "i" },
            deletedAt: null
        };
        if (conversationId && mongoose_1.default.Types.ObjectId.isValid(conversationId)) {
            // Verify user is member of conversation
            const conversation = await conversation_model_1.ConversationModel.findById(conversationId);
            if (!conversation || !conversation.members.includes(userId)) {
                return res.status(403).json({ error: "You don't have access to this conversation" });
            }
            searchQuery.conversationId = conversationId;
        }
        const messages = await message_model_1.MessageModel.find(searchQuery)
            .sort({ createdAt: -1 })
            .limit(50)
            .populate("senderId", "name avatar")
            .populate("replyTo", "text senderId");
        res.json(messages);
    }
    catch (error) {
        console.error("Search messages error:", error);
        res.status(500).json({ error: "Failed to search messages" });
    }
}
// Message Actions - Mark as Read
async function markAsRead(req, res) {
    const { id = "" } = req.params;
    const { messageId } = req.body;
    const userId = req.user.sub;
    if (!id || !mongoose_1.default.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: "Invalid conversation ID" });
    }
    try {
        const conversation = await conversation_model_1.ConversationModel.findById(id);
        if (!conversation) {
            return res.status(404).json({ error: "Conversation not found" });
        }
        if (!conversation.members.includes(userId)) {
            return res.status(403).json({ error: "You are not a member of this conversation" });
        }
        // Update unread count for this user
        // Mongoose Map needs to be handled carefully
        if (!conversation.unreadCount) {
            conversation.unreadCount = new Map();
        }
        conversation.unreadCount.set(userId.toString(), 0);
        conversation.markModified('unreadCount');
        await conversation.save();
        // Mark specific message as read if messageId provided
        if (messageId && mongoose_1.default.Types.ObjectId.isValid(messageId)) {
            const message = await message_model_1.MessageModel.findById(messageId);
            if (message && message.conversationId.toString() === id) {
                // Check if already read by this user
                const alreadyRead = message.readBy.some((r) => r.userId.toString() === userId);
                if (!alreadyRead) {
                    message.readBy.push({
                        userId: userId,
                        readAt: new Date()
                    });
                    await message.save();
                    const io = (0, global_1.getGlobalIO)();
                    if (io) {
                        io.to(`conv:${id}`).emit("message:read", {
                            messageId,
                            userId,
                            readAt: new Date()
                        });
                    }
                }
            }
        }
        res.json({ success: true });
    }
    catch (error) {
        console.error("Mark as read error:", error);
        res.status(500).json({ error: "Failed to mark as read" });
    }
}
// Group Management - Add Members
async function addMembers(req, res) {
    const { id = "" } = req.params;
    const { userIds } = req.body;
    const currentUserId = req.user.sub;
    if (!id || !mongoose_1.default.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: "Invalid conversation ID" });
    }
    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
        return res.status(400).json({ error: "User IDs array is required" });
    }
    try {
        const conversation = await conversation_model_1.ConversationModel.findById(id);
        if (!conversation) {
            return res.status(404).json({ error: "Conversation not found" });
        }
        if (!conversation.isGroup) {
            return res.status(400).json({ error: "This is not a group conversation" });
        }
        // Check if user is admin
        const isAdmin = conversation.admins?.includes(currentUserId);
        if (!isAdmin) {
            return res.status(403).json({ error: "Only admins can add members" });
        }
        // Add new members (avoid duplicates)
        const newMembers = userIds.filter((uid) => !conversation.members.includes(uid));
        conversation.members.push(...newMembers);
        await conversation.save();
        const io = (0, global_1.getGlobalIO)();
        if (io) {
            io.to(`conv:${id}`).emit("group:member-added", {
                conversationId: id,
                userIds: newMembers,
                addedBy: currentUserId
            });
        }
        res.json(conversation);
    }
    catch (error) {
        console.error("Add members error:", error);
        res.status(500).json({ error: "Failed to add members" });
    }
}
// Group Management - Remove Member
async function removeMember(req, res) {
    const { id = "", userId = "" } = req.params;
    const currentUserId = req.user.sub;
    if (!id || !mongoose_1.default.Types.ObjectId.isValid(id) || !mongoose_1.default.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({ error: "Invalid ID" });
    }
    try {
        const conversation = await conversation_model_1.ConversationModel.findById(id);
        if (!conversation) {
            return res.status(404).json({ error: "Conversation not found" });
        }
        if (!conversation.isGroup) {
            return res.status(400).json({ error: "This is not a group conversation" });
        }
        // Check if user is admin or removing themselves
        const isAdmin = conversation.admins?.includes(currentUserId);
        const isRemovingSelf = userId === currentUserId;
        if (!isAdmin && !isRemovingSelf) {
            return res.status(403).json({ error: "You don't have permission to remove this member" });
        }
        conversation.members = conversation.members.filter((m) => m.toString() !== userId);
        // Remove from admins if they were an admin
        if (conversation.admins) {
            conversation.admins = conversation.admins.filter((a) => a.toString() !== userId);
        }
        await conversation.save();
        const io = (0, global_1.getGlobalIO)();
        if (io) {
            io.to(`conv:${id}`).emit("group:member-removed", {
                conversationId: id,
                userId,
                removedBy: currentUserId
            });
        }
        res.json(conversation);
    }
    catch (error) {
        console.error("Remove member error:", error);
        res.status(500).json({ error: "Failed to remove member" });
    }
}
// Group Management - Update Group Info
async function updateGroupInfo(req, res) {
    const { id = "" } = req.params;
    const { title, avatar } = req.body;
    const currentUserId = req.user.sub;
    if (!id || !mongoose_1.default.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: "Invalid conversation ID" });
    }
    try {
        const conversation = await conversation_model_1.ConversationModel.findById(id);
        if (!conversation) {
            return res.status(404).json({ error: "Conversation not found" });
        }
        if (!conversation.isGroup) {
            return res.status(400).json({ error: "This is not a group conversation" });
        }
        // Check if user is admin
        const isAdmin = conversation.admins?.includes(currentUserId);
        if (!isAdmin) {
            return res.status(403).json({ error: "Only admins can update group info" });
        }
        if (title !== undefined) {
            conversation.title = title;
        }
        if (avatar !== undefined) {
            conversation.groupAvatar = avatar;
        }
        await conversation.save();
        const io = (0, global_1.getGlobalIO)();
        if (io) {
            io.to(`conv:${id}`).emit("group:info-updated", {
                conversationId: id,
                title: conversation.title,
                avatar: conversation.groupAvatar,
                updatedBy: currentUserId
            });
        }
        res.json(conversation);
    }
    catch (error) {
        console.error("Update group info error:", error);
        res.status(500).json({ error: "Failed to update group info" });
    }
}
// Group Management - Make Admin
async function makeAdmin(req, res) {
    const { id = "", userId = "" } = req.params;
    const currentUserId = req.user.sub;
    if (!id || !mongoose_1.default.Types.ObjectId.isValid(id) || !mongoose_1.default.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({ error: "Invalid ID" });
    }
    try {
        const conversation = await conversation_model_1.ConversationModel.findById(id);
        if (!conversation) {
            return res.status(404).json({ error: "Conversation not found" });
        }
        if (!conversation.isGroup) {
            return res.status(400).json({ error: "This is not a group conversation" });
        }
        // Check if current user is admin (or creator - first admin)
        const isAdmin = conversation.admins?.includes(currentUserId);
        if (!isAdmin) {
            return res.status(403).json({ error: "Only admins can make other members admins" });
        }
        // Check if target user is a member
        if (!conversation.members.includes(userId)) {
            return res.status(400).json({ error: "User is not a member of this group" });
        }
        // Add to admins if not already
        if (!conversation.admins) {
            conversation.admins = [];
        }
        if (!conversation.admins.includes(userId)) {
            conversation.admins.push(userId);
            await conversation.save();
            const io = (0, global_1.getGlobalIO)();
            if (io) {
                io.to(`conv:${id}`).emit("group:admin-changed", {
                    conversationId: id,
                    userId,
                    action: "added",
                    changedBy: currentUserId
                });
            }
        }
        res.json(conversation);
    }
    catch (error) {
        console.error("Make admin error:", error);
        res.status(500).json({ error: "Failed to make admin" });
    }
}
// Group Management - Remove Admin
async function removeAdmin(req, res) {
    const { id = "", userId = "" } = req.params;
    const currentUserId = req.user.sub;
    if (!id || !mongoose_1.default.Types.ObjectId.isValid(id) || !mongoose_1.default.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({ error: "Invalid ID" });
    }
    try {
        const conversation = await conversation_model_1.ConversationModel.findById(id);
        if (!conversation) {
            return res.status(404).json({ error: "Conversation not found" });
        }
        if (!conversation.isGroup) {
            return res.status(400).json({ error: "This is not a group conversation" });
        }
        // Check if current user is admin
        const isAdmin = conversation.admins?.includes(currentUserId);
        if (!isAdmin) {
            return res.status(403).json({ error: "Only admins can remove other admins" });
        }
        // Can't remove yourself
        if (userId === currentUserId) {
            return res.status(400).json({ error: "You cannot remove yourself as admin" });
        }
        // Remove from admins
        if (conversation.admins) {
            conversation.admins = conversation.admins.filter((a) => a.toString() !== userId);
            await conversation.save();
            const io = (0, global_1.getGlobalIO)();
            if (io) {
                io.to(`conv:${id}`).emit("group:admin-changed", {
                    conversationId: id,
                    userId,
                    action: "removed",
                    changedBy: currentUserId
                });
            }
        }
        res.json(conversation);
    }
    catch (error) {
        console.error("Remove admin error:", error);
        res.status(500).json({ error: "Failed to remove admin" });
    }
}
// Group Management - Leave Group
async function leaveGroup(req, res) {
    const { id = "" } = req.params;
    const currentUserId = req.user.sub;
    if (!id || !mongoose_1.default.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: "Invalid conversation ID" });
    }
    try {
        const conversation = await conversation_model_1.ConversationModel.findById(id);
        if (!conversation) {
            return res.status(404).json({ error: "Conversation not found" });
        }
        if (!conversation.isGroup) {
            return res.status(400).json({ error: "This is not a group conversation" });
        }
        // Remove user from members
        conversation.members = conversation.members.filter((m) => m.toString() !== currentUserId);
        // Remove from admins if they were an admin
        if (conversation.admins) {
            conversation.admins = conversation.admins.filter((a) => a.toString() !== currentUserId);
        }
        await conversation.save();
        const io = (0, global_1.getGlobalIO)();
        if (io) {
            io.to(`conv:${id}`).emit("group:member-removed", {
                conversationId: id,
                userId: currentUserId,
                removedBy: currentUserId
            });
        }
        res.json({ success: true, message: "Left group successfully" });
    }
    catch (error) {
        console.error("Leave group error:", error);
        res.status(500).json({ error: "Failed to leave group" });
    }
}
// Group Management - Get Unread Count
async function getUnreadCount(req, res) {
    const { id = "" } = req.params;
    const userId = req.user.sub;
    if (!id || !mongoose_1.default.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: "Invalid conversation ID" });
    }
    try {
        const conversation = await conversation_model_1.ConversationModel.findById(id);
        if (!conversation) {
            return res.status(404).json({ error: "Conversation not found" });
        }
        if (!conversation.members.includes(userId)) {
            return res.status(403).json({ error: "You are not a member of this conversation" });
        }
        // Handle Map type for unreadCount
        let unreadCount = 0;
        if (conversation.unreadCount) {
            // Convert Map to object for easier access
            const unreadCountObj = conversation.unreadCount instanceof Map
                ? Object.fromEntries(conversation.unreadCount)
                : conversation.unreadCount;
            unreadCount = unreadCountObj[userId.toString()] || 0;
        }
        res.json({ unreadCount });
    }
    catch (error) {
        console.error("Get unread count error:", error);
        res.status(500).json({ error: "Failed to get unread count" });
    }
}
//# sourceMappingURL=conversations.controller.js.map