"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initiateCall = initiateCall;
exports.getCallHistory = getCallHistory;
exports.endCall = endCall;
const call_model_1 = require("../models/call.model");
const conversation_model_1 = require("../models/conversation.model");
const global_1 = require("../socket/global");
const uuid_1 = require("uuid");
async function initiateCall(req, res) {
    try {
        const { conversationId, type, targetUserId } = req.body;
        const initiatorId = req.user.sub;
        console.log(`📞 Call Request Body:`, { conversationId, type, targetUserId });
        console.log(`📞 Call Initiator:`, { initiatorId });
        console.log(`📞 Creating call in conversation ${conversationId} by user ${initiatorId} to user ${targetUserId} (type: ${type})`);
        // Validate targetUserId is different from initiator
        if (targetUserId === initiatorId) {
            console.log(`❌ Cannot call yourself: targetUserId (${targetUserId}) same as initiator (${initiatorId})`);
            return res.status(400).json({ error: "Cannot call yourself" });
        }
        // Validate conversation membership
        const conversation = await conversation_model_1.ConversationModel.findById(conversationId);
        if (!conversation) {
            console.log(`❌ Conversation not found: ${conversationId}`);
            return res.status(404).json({ error: "Conversation not found" });
        }
        if (!conversation.members.includes(initiatorId)) {
            console.log(`❌ User ${initiatorId} not member of conversation ${conversationId}`);
            return res.status(403).json({ error: "You are not a member of this conversation" });
        }
        console.log(`✅ User ${initiatorId} is member of conversation ${conversationId}`);
        // Create call record
        const call = await call_model_1.CallModel.create({
            conversationId,
            initiatorId,
            participants: [initiatorId, targetUserId],
            type,
            status: 'initiated',
            metadata: {
                roomId: (0, uuid_1.v4)()
            }
        });
        console.log(`✅ Call created successfully:`, {
            callId: call._id,
            conversationId: conversationId,
            initiatorId: initiatorId,
            targetUserId: targetUserId,
            type: call.type,
            status: call.status,
            roomId: call.metadata?.roomId,
            startedAt: call.startedAt
        });
        // Emit to target user via Socket.IO
        const io = (0, global_1.getGlobalIO)();
        if (io) {
            // Try conversation room first, then personal room
            io.to(`conv:${conversationId}`).emit("call:incoming", {
                callId: call._id,
                initiatorId,
                type,
                roomId: call.metadata?.roomId,
                conversationId
            });
            // Also emit to personal room as backup
            io.to(`user:${targetUserId}`).emit("call:incoming", {
                callId: call._id,
                initiatorId,
                type,
                roomId: call.metadata?.roomId,
                conversationId
            });
            console.log(`📤 Broadcasting call to conversation room: conv:${conversationId}`);
            console.log(`📤 Broadcasting call to user room: user:${targetUserId}`);
            console.log(`📤 Notified user: ${targetUserId} about incoming call`);
        }
        res.json({
            success: true,
            call: {
                id: call._id,
                roomId: call.metadata?.roomId,
                status: call.status
            }
        });
    }
    catch (error) {
        console.error('❌ Error initiating call:', error);
        res.status(500).json({ error: "Failed to initiate call" });
    }
}
async function getCallHistory(req, res) {
    try {
        const userId = req.user.sub;
        console.log(`📞 Getting call history for user: ${userId}`);
        const calls = await call_model_1.CallModel.find({
            participants: userId,
            status: 'ended'
        })
            .populate('initiatorId', 'name email')
            .populate('participants', 'name email')
            .sort({ startedAt: -1 })
            .limit(20);
        console.log(`✅ Found ${calls.length} call records for user ${userId}`);
        res.json(calls);
    }
    catch (error) {
        console.error('❌ Error getting call history:', error);
        res.status(500).json({ error: "Failed to get call history" });
    }
}
async function endCall(req, res) {
    try {
        const { callId } = req.params;
        const userId = req.user.sub;
        const call = await call_model_1.CallModel.findById(callId);
        if (!call) {
            return res.status(404).json({ error: "Call not found" });
        }
        if (!call.participants.includes(userId)) {
            return res.status(403).json({ error: "You are not a participant of this call" });
        }
        // Update call status
        call.status = 'ended';
        call.endedAt = new Date();
        call.duration = call.endedAt.getTime() - call.startedAt.getTime();
        await call.save();
        console.log(`📞 Call ended by user ${userId}:`, {
            callId,
            duration: call.duration,
            participants: call.participants
        });
        // Notify all participants
        const io = (0, global_1.getGlobalIO)();
        if (io) {
            call.participants.forEach(participantId => {
                io.to(`user:${participantId}`).emit("call:ended", {
                    callId: call._id,
                    duration: call.duration
                });
            });
        }
        res.json({ success: true, duration: call.duration });
    }
    catch (error) {
        console.error('❌ Error ending call:', error);
        res.status(500).json({ error: "Failed to end call" });
    }
}
//# sourceMappingURL=calls.controller.js.map