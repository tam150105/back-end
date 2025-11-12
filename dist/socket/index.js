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
Object.defineProperty(exports, "__esModule", { value: true });
exports.initSocket = initSocket;
const socket_io_1 = require("socket.io");
const jwt_1 = require("../utils/jwt");
const message_model_1 = require("../models/message.model");
const conversation_model_1 = require("../models/conversation.model");
const call_model_1 = require("../models/call.model");
const global_1 = require("./global");
const uuid_1 = require("uuid");
// Map để track active sockets per user
const userSockets = new Map();
// Cache offer gần nhất theo callId để callee có thể xin lại nếu bị miss
const offerCache = new Map();
function initSocket(httpServer) {
    const defaultOrigin = process.env.FRONTEND_ORIGIN || "http://localhost:8081";
    const envOrigins = (process.env.FRONTEND_ORIGINS || "")
        .split(",")
        .map(s => s.trim())
        .filter(Boolean);
    const developmentOrigins = [
        "http://localhost:8081",
        "http://127.0.0.1:8081",
    ];
    const staticWhitelist = [defaultOrigin, ...envOrigins, ...developmentOrigins];
    const regexWhitelist = [
        /^https:\/\/.*\.vercel\.app$/i, // cho phép mọi app Vercel https
        /^https:\/\/.*\.netlify\.app$/i, // cho phép mọi app Netlify https
        /^https:\/\/.*\.ngrok-free\.app$/i, // cho phép ngrok free https
        /^https:\/\/.*\.ngrok\.app$/i, // cho phép ngrok (gói có phí)
        /^https:\/\/.*\.ngrok-free\.dev$/i, // cho phép ngrok-free.dev https (môi trường của bạn)
        /^http:\/\/10\.\d+\.\d+\.\d+:\d+$/, // Cho phép mọi IP 10.x.x.x (LAN)
        /^http:\/\/192\.168\.\d+\.\d+:\d+$/, // Cho phép mọi IP 192.168.x.x (LAN)
        /^http:\/\/172\.(1[6-9]|2[0-9]|3[0-1])\.\d+\.\d+:\d+$/, // Cho phép 172.16.0.0 – 172.31.255.255
        /^http:\/\/127\.0\.0\.1:\d+$/, // localhost theo IP
        /^http:\/\/localhost:\d+$/, // localhost theo hostname
    ];
    console.log(`[Socket.IO] CORS origins:`, staticWhitelist);
    console.log(`[Socket.IO] CORS regex patterns:`, regexWhitelist.map(r => r.toString()));
    const io = new socket_io_1.Server(httpServer, {
        cors: {
            origin: (origin, callback) => {
                if (!origin)
                    return callback(null, true); // Postman, server-to-server
                if (staticWhitelist.includes(origin))
                    return callback(null, true);
                if (regexWhitelist.some(r => r.test(origin)))
                    return callback(null, true);
                return callback(new Error("Not allowed by Socket.IO CORS"));
            },
            credentials: true,
            methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
            allowedHeaders: ["Content-Type", "Authorization"]
        }
    });
    // Set global IO instance
    (0, global_1.setGlobalIO)(io);
    // Tăng max listeners để tránh warning
    io.setMaxListeners(20);
    // Helper: lấy danh sách socketId đang active của một user
    const getSocketIdsForUser = (userId) => {
        const set = userSockets.get(String(userId));
        return set ? Array.from(set) : [];
    };
    // Helper: log topology cho danh sách userIds
    const logTopology = (label, userIds) => {
        const summary = userIds.map(uid => ({ userId: String(uid), sockets: getSocketIdsForUser(String(uid)) }));
        console.log(`[TOPO] ${label}:`, summary);
    };
    // Auth cho socket: lấy JWT từ auth.token hoặc header Authorization
    io.use((socket, next) => {
        const token = socket.handshake?.auth?.token
            || socket.handshake?.headers?.authorization?.split(" ")[1];
        try {
            const user = (0, jwt_1.verifyAccessToken)(token || "");
            socket.user = user;
            next();
        }
        catch {
            next(new Error("Authentication error"));
        }
    });
    io.on("connection", async (socket) => {
        const user = socket.user;
        console.log(`🔌 Socket connected: ${socket.id} for user: ${user.sub}`);
        // Tăng max listeners cho socket này
        socket.setMaxListeners(20);
        // Track socket mới (cho phép nhiều socket cùng lúc)
        if (!userSockets.has(user.sub)) {
            userSockets.set(user.sub, new Set());
        }
        userSockets.get(user.sub).add(socket.id);
        console.log(`✅ User ${user.sub} now has ${userSockets.get(user.sub).size} active socket(s)`);
        // Cleanup dead sockets trước khi disconnect
        const userSocketSet = userSockets.get(user.sub);
        const deadSockets = new Set();
        userSocketSet.forEach(socketId => {
            const existingSocket = io.sockets.sockets.get(socketId);
            if (!existingSocket || existingSocket.disconnected) {
                deadSockets.add(socketId);
            }
        });
        // Remove dead sockets
        deadSockets.forEach(socketId => {
            userSocketSet.delete(socketId);
            console.log(`🧹 Removed dead socket: ${socketId} for user: ${user.sub}`);
        });
        // Join vào phòng cá nhân để nhận notify riêng
        socket.join(`user:${user.sub}`);
        // Auto-join conversation nếu có conversationId trong handshake
        const conversationId = socket.handshake?.query?.conversationId || socket.handshake?.auth?.conversationId;
        if (conversationId && typeof conversationId === 'string') {
            console.log(`🌐 Auto-joining user ${user.sub} to conversation room: conv:${conversationId}`);
            socket.join(`conv:${conversationId}`);
            console.log(`✅ User ${user.sub} auto-joined room: conv:${conversationId}`);
        }
        // Debug: List all rooms this socket is in
        const rooms = Array.from(socket.rooms);
        console.log(`🏠 Socket ${socket.id} is now in rooms:`, rooms);
        // Client vào 1 cuộc hội thoại
        socket.on("conversation:join", (conversationId) => {
            console.log(`📱 User ${user.sub} joining conversation: ${conversationId}`);
            socket.join(`conv:${conversationId}`);
            console.log(`✅ User ${user.sub} joined room: conv:${conversationId}`);
            // Debug: List all rooms this socket is in
            const rooms = Array.from(socket.rooms);
            console.log(`🏠 Socket ${socket.id} is now in rooms:`, rooms);
        });
        socket.on("message:send", async (p) => {
            console.log(`📨 Socket message from user ${user.sub}:`, {
                conversationId: p.conversationId,
                text: p.text,
                hasFile: !!p.file
            });
            const conv = await conversation_model_1.ConversationModel.findById(p.conversationId);
            if (!conv || !conv.members.some(m => String(m) === user.sub)) {
                console.log(`❌ User ${user.sub} not authorized for conversation ${p.conversationId}`);
                return;
            }
            const msg = await message_model_1.MessageModel.create({
                conversationId: p.conversationId,
                senderId: user.sub,
                type: p.file ? "file" : "text",
                text: p.text,
                file: p.file
            });
            console.log(`✅ Socket message created:`, {
                messageId: msg._id,
                conversationId: p.conversationId,
                senderId: user.sub,
                text: p.text
            });
            await conversation_model_1.ConversationModel.findByIdAndUpdate(p.conversationId, { lastMessageAt: new Date() });
            // Phát tin tới room hội thoại + notify từng user
            const room = `conv:${p.conversationId}`;
            io.to(room).emit("message:new", msg);
            conv.members.forEach(m => io.to(`user:${m}`).emit("conversation:update", { conversationId: p.conversationId, lastMessageAt: new Date() }));
        });
        // Call initiate via Socket.IO
        socket.on("call:initiate", async (data) => {
            console.log(`📞 Socket call initiate from user ${user.sub}:`, data);
            try {
                // Extract and validate data
                const conversationId = data.conversationId;
                const callType = data.type || data.callType || 'video'; // Support both field names
                let targetUserId = data.targetUserId;
                console.log(`📞 Parsed data:`, { conversationId, callType, targetUserId });
                // Validate required fields
                if (!conversationId) {
                    console.log(`❌ Missing conversationId`);
                    socket.emit("call:error", { error: "Missing conversationId" });
                    return;
                }
                // Get conversation for validation and auto-detection
                const conversation = await conversation_model_1.ConversationModel.findById(conversationId);
                // Log conversation members for debugging
                if (conversation) {
                    console.log(`📞 Conversation members:`, conversation.members.map(m => String(m)));
                    console.log(`📞 Current user: ${user.sub}`);
                }
                // If targetUserId is missing or same as initiator, try to get it from conversation members
                if (!targetUserId || targetUserId === user.sub) {
                    console.log(`⚠️ Missing or invalid targetUserId (${targetUserId}), trying to get from conversation members`);
                    if (conversation && conversation.members.length > 1) {
                        // Find the other member (not the initiator)
                        targetUserId = String(conversation.members.find(memberId => String(memberId) !== String(user.sub)));
                        console.log(`📞 Auto-detected targetUserId: ${targetUserId}`);
                    }
                }
                // Validate targetUserId is different from initiator
                if (!targetUserId) {
                    console.log(`❌ Still missing targetUserId after auto-detection`);
                    socket.emit("call:error", { error: "Missing targetUserId - cannot determine target user" });
                    return;
                }
                if (targetUserId === user.sub) {
                    console.log(`❌ Cannot call yourself: targetUserId (${targetUserId}) same as initiator (${user.sub})`);
                    socket.emit("call:error", { error: "Cannot call yourself" });
                    return;
                }
                // Validate conversation membership
                if (!conversation) {
                    console.log(`❌ Conversation not found: ${conversationId}`);
                    socket.emit("call:error", { error: "Conversation not found" });
                    return;
                }
                if (!conversation.members.includes(user.sub)) {
                    console.log(`❌ User ${user.sub} not member of conversation ${conversationId}`);
                    socket.emit("call:error", { error: "You are not a member of this conversation" });
                    return;
                }
                console.log(`✅ User ${user.sub} is member of conversation ${conversationId}`);
                // Create call record
                const call = await call_model_1.CallModel.create({
                    conversationId: conversationId,
                    initiatorId: user.sub,
                    participants: [user.sub, targetUserId],
                    type: callType,
                    status: 'initiated',
                    metadata: {
                        roomId: (0, uuid_1.v4)()
                    }
                });
                console.log(`✅ Call created successfully:`, {
                    callId: call._id,
                    conversationId: conversationId,
                    initiatorId: user.sub,
                    targetUserId: targetUserId,
                    type: call.type,
                    status: call.status,
                    roomId: call.metadata?.roomId,
                    startedAt: call.startedAt
                });
                // Topology log: các socket của initiator/target
                logTopology(`call:initiate participants`, [String(user.sub), String(targetUserId)]);
                // Emit to target user
                io.to(`conv:${conversationId}`).emit("call:incoming", {
                    callId: call._id,
                    initiatorId: user.sub,
                    type: callType,
                    roomId: call.metadata?.roomId,
                    conversationId: conversationId
                });
                io.to(`user:${targetUserId}`).emit("call:incoming", {
                    callId: call._id,
                    initiatorId: user.sub,
                    type: callType,
                    roomId: call.metadata?.roomId,
                    conversationId: conversationId
                });
                console.log(`📤 Broadcasting call to conversation room: conv:${conversationId}`);
                console.log(`📤 Broadcasting call to user room: user:${targetUserId}`);
                console.log(`📤 Notified user: ${targetUserId} about incoming call`);
                // Emit call:created to all participants
                call.participants.forEach(participantId => {
                    io.to(`user:${participantId}`).emit("call:created", {
                        callId: call._id,
                        conversationId: conversationId,
                        initiatorId: user.sub,
                        type: call.type,
                        status: call.status,
                        roomId: call.metadata?.roomId,
                        startedAt: call.startedAt
                    });
                });
                console.log(`📤 Emitted call:created to ${call.participants.length} participants`);
                // Send success response
                socket.emit("call:initiated", {
                    callId: call._id,
                    roomId: call.metadata?.roomId,
                    status: call.status
                });
            }
            catch (error) {
                console.error('❌ Error initiating call via socket:', error);
                socket.emit("call:error", { error: "Failed to initiate call" });
            }
        });
        // WEbRTC call events
        socket.on("call:accepted", async (data) => {
            try {
                console.log(`📞 Call accepted: ${data.callId}`);
                const updated = await call_model_1.CallModel.findByIdAndUpdate(data.callId, { status: 'accepted' }, { new: true });
                if (!updated) {
                    console.log(`❌ Call not found for call:accepted → ${data.callId}`);
                    return;
                }
                // Notify initiator that the callee accepted
                io.to(`user:${updated.initiatorId}`).emit("call:accepted", {
                    callId: String(updated._id),
                    conversationId: String(updated.conversationId),
                    roomId: updated.metadata?.roomId,
                    participants: updated.participants.map(p => String(p)),
                    type: updated.type,
                    status: updated.status
                });
                // Also notify the callee with participants
                updated.participants.forEach(participantId => {
                    if (String(participantId) !== String(updated.initiatorId)) {
                        io.to(`user:${participantId}`).emit("call:accepted", {
                            callId: String(updated._id),
                            conversationId: String(updated.conversationId),
                            roomId: updated.metadata?.roomId,
                            participants: updated.participants.map(p => String(p)),
                            type: updated.type,
                            status: updated.status
                        });
                    }
                });
                // Also broadcast to all participants' personal rooms to sync UI state
                updated.participants.forEach(participantId => {
                    io.to(`user:${participantId}`).emit("call:state", {
                        callId: String(updated._id),
                        status: updated.status
                    });
                });
            }
            catch (err) {
                console.error('❌ Error handling call:accepted:', err);
            }
        });
        socket.on("call:answer", async (data) => {
            console.log(`�� Call answered: ${data.callId}`);
            // Update call status
            await call_model_1.CallModel.findByIdAndUpdate(data.callId, {
                status: 'active',
                'metadata.sdpAnswer': data.sdpAnswer
            });
            // Forward answer to initiator
            const call = await call_model_1.CallModel.findById(data.callId);
            if (call) {
                io.to(`user:${call.initiatorId}`).emit("call:answer", {
                    callId: data.callId,
                    sdpAnswer: data.sdpAnswer
                });
            }
        });
        socket.on("call:reject", async (data) => {
            console.log(`�� Call rejected: ${data.callId}`);
            // Update call status
            await call_model_1.CallModel.findByIdAndUpdate(data.callId, {
                status: 'rejected'
            });
            // Notify initiator
            const call = await call_model_1.CallModel.findById(data.callId);
            if (call) {
                io.to(`user:${call.initiatorId}`).emit("call:rejected", {
                    callId: data.callId
                });
            }
        });
        // Call Reactions
        socket.on("call:reaction", async (data) => {
            try {
                console.log(`🎉 Call reaction: ${data.emoji} for call ${data.callId} from user ${user.sub}`);
                const call = await call_model_1.CallModel.findById(data.callId);
                if (!call) {
                    console.log(`❌ Call not found for reaction: ${data.callId}`);
                    return;
                }
                // Verify user is a participant
                if (!call.participants.some(p => String(p) === user.sub)) {
                    console.log(`❌ User ${user.sub} not a participant of call ${data.callId}`);
                    return;
                }
                // Broadcast reaction to all participants
                call.participants.forEach(participantId => {
                    io.to(`user:${participantId}`).emit("call:reaction", {
                        callId: data.callId,
                        emoji: data.emoji,
                        fromUserId: user.sub,
                        timestamp: Date.now()
                    });
                });
                console.log(`✅ Reaction broadcasted to ${call.participants.length} participants`);
            }
            catch (error) {
                console.error('❌ Error handling call:reaction:', error);
            }
        });
        // Screen Sharing Events
        socket.on("call:screen-sharing-started", async (data) => {
            try {
                console.log(`🖥️ Screen sharing started for call ${data.callId} by user ${user.sub}`);
                const call = await call_model_1.CallModel.findById(data.callId);
                if (!call) {
                    console.log(`❌ Call not found for screen sharing: ${data.callId}`);
                    return;
                }
                // Verify user is a participant
                if (!call.participants.some(p => String(p) === user.sub)) {
                    console.log(`❌ User ${user.sub} not a participant of call ${data.callId}`);
                    return;
                }
                // Update call metadata
                if (!call.metadata) {
                    call.metadata = { roomId: '' };
                }
                call.metadata.screenSharing = {
                    isActive: true,
                    userId: user.sub
                };
                await call.save();
                // Broadcast to all participants
                call.participants.forEach(participantId => {
                    io.to(`user:${participantId}`).emit("call:screen-sharing-started", {
                        callId: data.callId,
                        userId: user.sub
                    });
                });
                console.log(`✅ Screen sharing started broadcasted to ${call.participants.length} participants`);
            }
            catch (error) {
                console.error('❌ Error handling call:screen-sharing-started:', error);
            }
        });
        socket.on("call:screen-sharing-stopped", async (data) => {
            try {
                console.log(`🖥️ Screen sharing stopped for call ${data.callId} by user ${user.sub}`);
                const call = await call_model_1.CallModel.findById(data.callId);
                if (!call) {
                    console.log(`❌ Call not found for screen sharing: ${data.callId}`);
                    return;
                }
                // Update call metadata
                if (call.metadata?.screenSharing) {
                    call.metadata.screenSharing.isActive = false;
                    await call.save();
                }
                // Broadcast to all participants
                call.participants.forEach(participantId => {
                    io.to(`user:${participantId}`).emit("call:screen-sharing-stopped", {
                        callId: data.callId,
                        userId: user.sub
                    });
                });
                console.log(`✅ Screen sharing stopped broadcasted to ${call.participants.length} participants`);
            }
            catch (error) {
                console.error('❌ Error handling call:screen-sharing-stopped:', error);
            }
        });
        // WebRTC Signaling Events
        socket.on("webrtc:offer", async (data) => {
            try {
                const senderUserId = user.sub;
                console.log("[SIGNAL] OFFER_IN", {
                    callId: data?.callId,
                    fromUserId: senderUserId,
                    targetUserId: data?.targetUserId,
                    hasOffer: !!data?.offer
                });
                if (!data?.callId || !data?.offer) {
                    console.log("❌ webrtc:offer missing callId or offer");
                    return;
                }
                let targetUserId = data.targetUserId;
                const call = await call_model_1.CallModel.findById(data.callId);
                if (!call) {
                    console.log(`❌ webrtc:offer call not found: ${data.callId}`);
                    return;
                }
                const participants = (call.participants || []).map(String);
                if (!targetUserId || !participants.includes(String(targetUserId))) {
                    targetUserId = participants.find(p => p !== String(senderUserId));
                }
                if (!targetUserId) {
                    console.log(`❌ webrtc:offer cannot resolve target user for call ${data.callId}`);
                    return;
                }
                const socketsSet = userSockets.get(String(targetUserId));
                const destCount = socketsSet ? socketsSet.size : 0;
                console.log("[SIGNAL] OFFER_FORWARD", {
                    callId: data.callId,
                    fromUserId: senderUserId,
                    toUserId: targetUserId,
                    destSockets: destCount
                });
                // Topology log: socket của sender/target thời điểm forward
                logTopology(`offer forward topology`, [String(senderUserId), String(targetUserId)]);
                // Lưu offer vào cache theo callId
                offerCache.set(String(data.callId), {
                    offer: data.offer,
                    fromUserId: String(senderUserId),
                    toUserId: String(targetUserId),
                    updatedAt: Date.now()
                });
                console.log("[CACHE] OFFER_SAVED", { callId: data.callId });
                io.to(`user:${targetUserId}`).emit("webrtc:offer", {
                    callId: data.callId,
                    offer: data.offer,
                    fromUserId: senderUserId
                });
                console.log("[SIGNAL] FORWARD_OK:OFFER", {
                    callId: data.callId,
                    toUserId: targetUserId,
                    destSockets: destCount
                });
            }
            catch (err) {
                console.error("❌ Error forwarding webrtc:offer:", err);
            }
        });
        socket.on("webrtc:answer", async (data) => {
            try {
                console.log("[SIGNAL] ANSWER_IN", {
                    callId: data?.callId,
                    fromUserId: user.sub,
                    targetUserId: data?.targetUserId,
                    hasAnswer: !!data?.answer
                });
                let targetUserId = data.targetUserId;
                const senderUserId = user.sub;
                if (!data.callId) {
                    console.log("❌ webrtc:answer missing callId");
                    return;
                }
                const call = await call_model_1.CallModel.findById(data.callId);
                if (!call) {
                    console.log(`❌ webrtc:answer call not found: ${data.callId}`);
                    return;
                }
                // Resolve targetUserId by finding the other participant in the call
                const participants = (call.participants || []).map(String);
                if (!targetUserId || !participants.includes(String(targetUserId))) {
                    targetUserId = participants.find(p => p !== String(senderUserId));
                }
                if (!targetUserId) {
                    console.log(`❌ webrtc:answer cannot resolve target user for call ${data.callId}`);
                    return;
                }
                const socketsSet = userSockets.get(String(targetUserId));
                const destCount = socketsSet ? socketsSet.size : 0;
                console.log("[SIGNAL] ANSWER_FORWARD", {
                    callId: data.callId,
                    fromUserId: senderUserId,
                    toUserId: targetUserId,
                    destSockets: destCount
                });
                // Topology log: socket của sender/target thời điểm forward
                logTopology(`answer forward topology`, [String(senderUserId), String(targetUserId)]);
                io.to(`user:${targetUserId}`).emit("webrtc:answer", {
                    callId: data.callId,
                    answer: data.answer,
                    fromUserId: senderUserId
                });
                console.log("[SIGNAL] FORWARD_OK:ANSWER", {
                    callId: data.callId,
                    toUserId: targetUserId,
                    destSockets: destCount
                });
                // Optional: sync call state
                io.to(`user:${senderUserId}`).emit("call:state", { callId: data.callId, status: call.status });
                io.to(`user:${targetUserId}`).emit("call:state", { callId: data.callId, status: call.status });
            }
            catch (err) {
                console.error("❌ Error forwarding webrtc:answer:", err);
            }
        });
        socket.on("webrtc:ice-candidate", async (data) => {
            try {
                const senderUserId = user.sub;
                console.log("[SIGNAL] ICE_IN", {
                    callId: data?.callId,
                    fromUserId: senderUserId,
                    targetUserId: data?.targetUserId,
                    hasCandidate: !!data?.candidate
                });
                if (!data?.callId || !data?.candidate) {
                    console.log("❌ webrtc:ice-candidate missing callId or candidate");
                    return;
                }
                let targetUserId = data.targetUserId;
                const call = await call_model_1.CallModel.findById(data.callId);
                if (!call) {
                    console.log(`❌ webrtc:ice-candidate call not found: ${data.callId}`);
                    return;
                }
                const participants = (call.participants || []).map(String);
                if (!targetUserId || !participants.includes(String(targetUserId))) {
                    targetUserId = participants.find(p => p !== String(senderUserId));
                }
                if (!targetUserId) {
                    console.log(`❌ webrtc:ice-candidate cannot resolve target user for call ${data.callId}`);
                    return;
                }
                const socketsSet = userSockets.get(String(targetUserId));
                const destCount = socketsSet ? socketsSet.size : 0;
                console.log("[SIGNAL] ICE_FORWARD", {
                    callId: data.callId,
                    fromUserId: senderUserId,
                    toUserId: targetUserId,
                    destSockets: destCount
                });
                // Topology log: socket của sender/target thời điểm forward
                logTopology(`ice forward topology`, [String(senderUserId), String(targetUserId)]);
                io.to(`user:${targetUserId}`).emit("webrtc:ice-candidate", {
                    callId: data.callId,
                    candidate: data.candidate,
                    fromUserId: senderUserId
                });
                console.log("[SIGNAL] FORWARD_OK:ICE", {
                    callId: data.callId,
                    toUserId: targetUserId,
                    destSockets: destCount
                });
            }
            catch (err) {
                console.error("❌ Error forwarding webrtc:ice-candidate:", err);
            }
        });
        // Allow callee to request the latest offer if missed
        socket.on("webrtc:request-offer", async (data) => {
            try {
                const requesterId = user.sub;
                const callId = String(data?.callId || "");
                if (!callId) {
                    console.log("❌ request-offer missing callId");
                    return;
                }
                // Try cache first
                const cached = offerCache.get(callId);
                if (cached) {
                    console.log("[REQUEST_OFFER] CACHE_HIT", { callId, toUserId: requesterId, fromUserId: cached.fromUserId });
                    io.to(`user:${requesterId}`).emit("webrtc:offer", {
                        callId,
                        offer: cached.offer,
                        fromUserId: cached.fromUserId
                    });
                    return;
                }
                // Resolve caller (initiator) from DB and ask them to resend
                const call = await call_model_1.CallModel.findById(callId);
                if (!call) {
                    console.log("❌ request-offer call not found", { callId });
                    return;
                }
                const participants = (call.participants || []).map(String);
                // Prefer initiator as the one to resend offer
                const callerId = String(call.initiatorId) || participants.find(p => p !== requesterId);
                if (!callerId) {
                    console.log("❌ request-offer cannot resolve caller", { callId });
                    return;
                }
                const destSockets = getSocketIdsForUser(callerId).length;
                console.log("[REQUEST_OFFER] FORWARD_REQUEST", { callId, toCallerId: callerId, destSockets });
                io.to(`user:${callerId}`).emit("webrtc:please-send-offer", {
                    callId,
                    targetUserId: requesterId
                });
            }
            catch (err) {
                console.error("❌ Error handling webrtc:request-offer:", err);
            }
        });
        // Typing Indicators
        socket.on("typing:start", async (data) => {
            try {
                const conversation = await conversation_model_1.ConversationModel.findById(data.conversationId);
                if (!conversation || !conversation.members.includes(user.sub)) {
                    return;
                }
                // Update typingUsers array
                const existingTyping = conversation.typingUsers?.find((t) => t.userId.toString() === user.sub);
                if (!existingTyping) {
                    if (!conversation.typingUsers) {
                        conversation.set('typingUsers', []);
                    }
                    conversation.typingUsers.push({
                        userId: user.sub,
                        startedAt: new Date()
                    });
                    await conversation.save();
                }
                // Get user name for typing indicator
                const { UserModel } = await Promise.resolve().then(() => __importStar(require("../models/user.model")));
                const userDoc = await UserModel.findById(user.sub);
                const userName = userDoc?.name || "User";
                // Broadcast to conversation room (except sender)
                socket.to(`conv:${data.conversationId}`).emit("typing:start", {
                    conversationId: data.conversationId,
                    userId: user.sub,
                    userName
                });
            }
            catch (error) {
                console.error("Typing start error:", error);
            }
        });
        socket.on("typing:stop", async (data) => {
            try {
                const conversation = await conversation_model_1.ConversationModel.findById(data.conversationId);
                if (!conversation) {
                    return;
                }
                // Remove from typingUsers
                if (conversation.typingUsers) {
                    const filtered = conversation.typingUsers.filter((t) => t.userId.toString() !== user.sub);
                    conversation.set('typingUsers', filtered);
                    await conversation.save();
                }
                // Broadcast to conversation room (except sender)
                socket.to(`conv:${data.conversationId}`).emit("typing:stop", {
                    conversationId: data.conversationId,
                    userId: user.sub
                });
            }
            catch (error) {
                console.error("Typing stop error:", error);
            }
        });
        // Online Status - Update when user connects
        const { UserModel } = await Promise.resolve().then(() => __importStar(require("../models/user.model")));
        await UserModel.findByIdAndUpdate(user.sub, {
            onlineStatus: "online",
            lastSeen: new Date()
        });
        // Broadcast online status to friends/conversation members
        const userConversations = await conversation_model_1.ConversationModel.find({ members: user.sub });
        userConversations.forEach(async (conv) => {
            conv.members.forEach(async (memberId) => {
                if (memberId.toString() !== user.sub) {
                    io.to(`user:${memberId}`).emit("user:status", {
                        userId: user.sub,
                        status: "online",
                        lastSeen: new Date()
                    });
                }
            });
        });
        socket.on("disconnect", async (reason) => {
            console.log(`🔌 Socket disconnected: ${socket.id} for user: ${user.sub}, reason: ${reason}`);
            // Cleanup: Remove socket from tracking
            if (userSockets.has(user.sub)) {
                const userSocketSet = userSockets.get(user.sub);
                userSocketSet.delete(socket.id);
                if (userSocketSet.size === 0) {
                    userSockets.delete(user.sub);
                    console.log(`🧹 Removed user ${user.sub} from tracking (no active sockets)`);
                    // Update user offline status
                    const { UserModel } = await Promise.resolve().then(() => __importStar(require("../models/user.model")));
                    await UserModel.findByIdAndUpdate(user.sub, {
                        onlineStatus: "offline",
                        lastSeen: new Date()
                    });
                    // Broadcast offline status
                    const convs = await conversation_model_1.ConversationModel.find({ members: user.sub });
                    convs.forEach((conv) => {
                        conv.members.forEach((memberId) => {
                            if (memberId.toString() !== user.sub) {
                                io.to(`user:${memberId}`).emit("user:status", {
                                    userId: user.sub,
                                    status: "offline",
                                    lastSeen: new Date()
                                });
                            }
                        });
                    });
                }
                else {
                    console.log(`🧹 User ${user.sub} still has ${userSocketSet.size} active socket(s)`);
                }
            }
            // Clean up typing indicators
            const conversations = await conversation_model_1.ConversationModel.find({ members: user.sub });
            for (const conv of conversations) {
                if (conv.typingUsers) {
                    const hadTyping = conv.typingUsers.some((t) => t.userId.toString() === user.sub);
                    if (hadTyping) {
                        const filtered = conv.typingUsers.filter((t) => t.userId.toString() !== user.sub);
                        conv.set('typingUsers', filtered);
                        await conv.save();
                        // Broadcast typing stop
                        socket.to(`conv:${conv._id}`).emit("typing:stop", {
                            conversationId: conv._id.toString(),
                            userId: user.sub
                        });
                    }
                }
            }
        });
        // Handle connection errors
        socket.on("error", (error) => {
            console.error(`❌ Socket error for user ${user.sub}:`, error);
        });
    });
    return io;
}
//# sourceMappingURL=index.js.map