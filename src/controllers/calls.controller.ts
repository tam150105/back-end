// src/controllers/calls.controller.ts
import { Request, Response } from "express";
import { CallModel } from "../models/call.model";
import { ConversationModel } from "../models/conversation.model";
import { getGlobalIO } from "../socket/global";
import { v4 as uuidv4 } from 'uuid';

export async function initiateCall(req: Request, res: Response) {
  try {
    const { conversationId, type, targetUserId } = req.body;
    const initiatorId = req.user!.sub;

    console.log(`📞 Call Request Body:`, { conversationId, type, targetUserId });
    console.log(`📞 Call Initiator:`, { initiatorId });
    console.log(`📞 Creating call in conversation ${conversationId} by user ${initiatorId} to user ${targetUserId} (type: ${type})`);

    // Validate targetUserId is different from initiator
    if (targetUserId === initiatorId) {
      console.log(`❌ Cannot call yourself: targetUserId (${targetUserId}) same as initiator (${initiatorId})`);
      return res.status(400).json({ error: "Cannot call yourself" });
    }

    // Validate conversation membership
    const conversation = await ConversationModel.findById(conversationId);
    if (!conversation) {
      console.log(`❌ Conversation not found: ${conversationId}`);
      return res.status(404).json({ error: "Conversation not found" });
    }

    if (!conversation.members.includes(initiatorId as any)) {
      console.log(`❌ User ${initiatorId} not member of conversation ${conversationId}`);
      return res.status(403).json({ error: "You are not a member of this conversation" });
    }

    console.log(`✅ User ${initiatorId} is member of conversation ${conversationId}`);

    // Create call record
    const call = await CallModel.create({
      conversationId,
      initiatorId,
      participants: [initiatorId, targetUserId],
      type,
      status: 'initiated',
      metadata: {
        roomId: uuidv4()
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
    const io = getGlobalIO();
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

  } catch (error) {
    console.error('❌ Error initiating call:', error);
    res.status(500).json({ error: "Failed to initiate call" });
  }
}

export async function getCallHistory(req: Request, res: Response) {
  try {
    const userId = req.user!.sub;
    console.log(`📞 Getting call history for user: ${userId}`);
    
    const calls = await CallModel.find({
      participants: userId,
      status: 'ended'
    })
    .populate('initiatorId', 'name email')
    .populate('participants', 'name email')
    .sort({ startedAt: -1 })
    .limit(20);
    
    console.log(`✅ Found ${calls.length} call records for user ${userId}`);
    res.json(calls);
  } catch (error) {
    console.error('❌ Error getting call history:', error);
    res.status(500).json({ error: "Failed to get call history" });
  }
}

export async function endCall(req: Request, res: Response) {
  try {
    const { callId } = req.params;
    const userId = req.user!.sub;

    const call = await CallModel.findById(callId);
    if (!call) {
      return res.status(404).json({ error: "Call not found" });
    }

    if (!call.participants.includes(userId as any)) {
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
    const io = getGlobalIO();
    if (io) {
      call.participants.forEach(participantId => {
        io.to(`user:${participantId}`).emit("call:ended", {
          callId: call._id,
          duration: call.duration
        });
      });
    }

    res.json({ success: true, duration: call.duration });

  } catch (error) {
    console.error('❌ Error ending call:', error);
    res.status(500).json({ error: "Failed to end call" });
  }
}