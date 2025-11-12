import { Request, Response } from "express";
import { ConversationModel } from "../models/conversation.model";
import { MessageModel } from "../models/message.model";
import mongoose from "mongoose";
import { getGlobalIO } from "../socket/global";

// Revoke Message - delete for everyone with placeholder
export async function revokeMessage(req: Request, res: Response) {
  const { id = "" } = req.params as { id?: string };
  const userId = req.user!.sub;

  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid message ID" });
  }

  try {
    const message = await MessageModel.findById(id);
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
    message.set("revokedBy", userId as any);
    message.set("text", null as any);
    message.set("file", null as any);
    await message.save();

    const io = getGlobalIO();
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
  } catch (error) {
    console.error("Revoke message error:", error);
    res.status(500).json({ error: "Failed to revoke message" });
  }
}

export async function createConversation(req: Request, res: Response) {
  const me = req.user!.sub;
  const { members, title } = req.body;
  
  if (!members || !Array.isArray(members)) {
    return res.status(400).json({ error: "Members array is required" });
  }
  
  // Đảm bảo user hiện tại được bao gồm và loại bỏ trùng lặp
  const allMembers = Array.from(new Set([me, ...members]));
  
  // Đối với cuộc trò chuyện 1-1, kiểm tra xem đã tồn tại chưa
  if (allMembers.length === 2) {
    const existingConv = await ConversationModel.findOne({
      members: { $all: allMembers },
      isGroup: false
    });
    
    if (existingConv) {
      return res.json(existingConv);
    }
  }
  
  const isGroup = allMembers.length > 2;
  const conv = await ConversationModel.create({
    members: allMembers,
    isGroup: isGroup,
    title: title || (isGroup ? `Group (${allMembers.length})` : undefined),
    // Set creator as admin for group chats
    admins: isGroup ? [me] : undefined,
  });
  
  res.status(201).json(conv);
}


export async function listConversations(req: Request, res: Response) {
  const me = req.user!.sub;
  const convs = await ConversationModel
    .find({ members: me })
    .sort({ lastMessageAt: -1 })
    .limit(50);
  
  // Populate thông tin thành viên cuối gửi tin nhắn cho group chat (loại trừ bản thân)
  const populatedConvs = await Promise.all(convs.map(async (conv) => {
    const convObj = conv.toObject();
    
    // Note: keep unreadCount as-is on the document; convert only when returning if needed
    
    if (conv.isGroup && conv.lastMessageAt) {
      // Tìm tin nhắn cuối cùng
      const lastMessage = await MessageModel
        .findOne({ conversationId: conv._id })
        .sort({ createdAt: -1 })
        .lean();
      
      if (lastMessage && lastMessage.senderId) {
        // Nếu bản thân là người cuối gửi tin nhắn, tìm tin nhắn trước đó
        if (lastMessage.senderId.toString() === me) {
          // Tìm tin nhắn trước đó từ thành viên khác
          const previousMessage = await MessageModel
            .findOne({ 
              conversationId: conv._id,
              senderId: { $ne: me }
            })
            .sort({ createdAt: -1 })
            .lean();
          
          if (previousMessage && previousMessage.senderId) {
            const { UserModel } = await import("../models/user.model");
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
        } else {
          // Nếu thành viên khác là người cuối gửi tin nhắn
          const { UserModel } = await import("../models/user.model");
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
export async function listMessages(req: Request, res: Response) {
  const { id } = req.params;
  const userId = req.user!.sub;
  
  // Validate conversationId
  if (!id || id === 'undefined' || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid conversation ID" });
  }
  
  const { cursor } = req.query as { cursor?: string };
  const q: any = { conversationId: id };
  if (cursor) q.createdAt = { $lt: new Date(cursor) };
  
  try {
    // Kiểm tra user có trong conversation không
    const conversation = await ConversationModel.findById(id);
    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }
    
    if (!conversation.members.includes(userId as any)) {
      return res.status(403).json({ error: "You are not a member of this conversation" });
    }
    
    // Tự động join conversation room cho user này
    const io = getGlobalIO();
    if (io) {
      // Tìm socket của user này
      const userSockets = await io.in(`user:${userId}`).fetchSockets();
      if (userSockets.length > 0) {
        const socket = userSockets[0]!;
        socket.join(`conv:${id}`);
        console.log(`🔄 Auto-joined user ${userId} to conversation room: conv:${id}`);
        
        // Debug: List all rooms this socket is in
        const rooms = Array.from(socket.rooms);
        console.log(`🏠 Socket ${socket.id} is now in rooms:`, rooms);
      } else {
        console.log(`⚠️ No socket found for user ${userId} to auto-join conversation`);
      }
    }
    
    const msgs = await MessageModel
      .find(q)
      .sort({ createdAt: -1 })
      .limit(30)
      .populate("replyTo", "text senderId createdAt")
      .populate("senderId", "name avatar")
      .lean();
    
    // Filter out deleted messages or show them as deleted
    const filteredMsgs = msgs.map((msg: any) => {
      const sender = msg.senderId;
      const normalizedSenderId =
        typeof sender === "object" && sender?._id
          ? sender._id.toString()
          : typeof sender === "string"
            ? sender
            : sender?.toString?.();

      const base: any = {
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
  } catch (error) {
    console.error("List messages error:", error);
    res.status(500).json({ error: "Failed to load messages" });
  }
}

// Lấy thông tin người đối diện trong cuộc trò chuyện 1-1
export async function getOpponentInfo(req: Request, res: Response) {
  const { id } = req.params;
  const currentUserId = req.user!.sub;
  
  try {
    // Validate conversationId
    if (!id || id === 'undefined' || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid conversation ID" });
    }
    
    // Lấy thông tin conversation
    const conversation = await ConversationModel.findById(id);
    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }
    
    // Kiểm tra user có trong conversation không
    if (!conversation.members.includes(currentUserId as any)) {
      return res.status(403).json({ error: "You are not a member of this conversation" });
    }
    
    // Tìm người đối diện (không phải user hiện tại)
    const opponentId = conversation.members.find(memberId => memberId.toString() !== currentUserId);
    
    if (!opponentId) {
      return res.status(404).json({ error: "No opponent found in this conversation" });
    }
    
    // Lấy thông tin người đối diện
    const { UserModel } = await import("../models/user.model");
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
  } catch (error) {
    console.error("Get opponent info error:", error);
    res.status(500).json({ error: "Failed to get opponent information" });
  }
}

// Helper function để tính toán thời gian hoạt động cuối
function getLastActiveText(lastActive: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - lastActive.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffMinutes < 1) {
    return "Hoạt động vừa xong";
  } else if (diffMinutes < 60) {
    return `Hoạt động ${diffMinutes} phút trước`;
  } else if (diffHours < 24) {
    return `Hoạt động ${diffHours} giờ trước`;
  } else if (diffDays < 7) {
    return `Hoạt động ${diffDays} ngày trước`;
  } else {
    return "Hoạt động cách đây hơn 1 tuần";
  }
}

// Tạo tin nhắn mới
export async function createMessage(req: Request, res: Response) {
  const { id } = req.params;
  const { text, file, type, replyTo } = req.body as {
    text?: string;
    type?: "text" | "file" | "image";
    file?: { url: string; name: string; size: number; mime: string };
    replyTo?: string;
  };
  const senderId = req.user!.sub;
  
  console.log(`🚀 Creating message in conversation ${id} by user ${senderId}`);
  console.log(`📝 Message content: "${text}" (type: ${type})`);
  
  // Validate conversationId
  if (!id || id === 'undefined' || !mongoose.Types.ObjectId.isValid(id)) {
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
    const conversation = await ConversationModel.findById(id);
    if (!conversation) {
      console.log(`❌ Conversation not found: ${id}`);
      return res.status(404).json({ error: "Conversation not found" });
    }
    
    if (!conversation.members.includes(senderId as any)) {
      console.log(`❌ User ${senderId} not member of conversation ${id}`);
      return res.status(403).json({ error: "You are not a member of this conversation" });
    }
    
    console.log(`✅ User ${senderId} is member of conversation ${id}`);
    
    // Determine message type
    const resolvedType: "text" | "file" | "image" = hasFile
      ? (type || (file!.mime?.startsWith("image/") ? "image" : "file"))
      : "text";

    // Validate replyTo if provided
    if (replyTo && !mongoose.Types.ObjectId.isValid(replyTo)) {
      return res.status(400).json({ error: "Invalid replyTo message ID" });
    }

    // Tạo tin nhắn
    const msg = await MessageModel.create({
      conversationId: id,
      senderId: senderId,
      type: resolvedType,
      text: hasText ? text!.trim() : undefined,
      file: hasFile ? file : undefined,
      replyTo: replyTo && mongoose.Types.ObjectId.isValid(replyTo) ? replyTo : undefined,
    });
    
    console.log(`✅ Message created successfully:`, {
      messageId: msg._id,
      conversationId: id,
      senderId: senderId,
      text: hasText ? text!.trim() : undefined,
      type: msg.type,
      createdAt: msg.createdAt
    });
    
    // Cập nhật lastMessageAt và unread count
    // Increment unread count for all members except sender
    if (!conversation.unreadCount) {
      conversation.unreadCount = new Map();
    }
    conversation.members.forEach((memberId: any) => {
      if (memberId.toString() !== senderId) {
        const currentCount = conversation.unreadCount?.get(memberId.toString()) || 0;
        conversation.unreadCount!.set(memberId.toString(), currentCount + 1);
      }
    });
    conversation.lastMessageAt = new Date();
    conversation.markModified('unreadCount');
    await conversation.save();
    
    console.log(`✅ Updated lastMessageAt and unread counts for conversation ${id}`);
    
    // Broadcast message via Socket.IO
    const io = getGlobalIO();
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
    } else {
      console.log(`⚠️ Socket.IO not available for broadcasting`);
    }
    
    res.status(201).json(msg);
  } catch (error) {
    console.error("❌ Create message error:", error);
    res.status(500).json({ error: "Failed to create message" });
  }
}

// Message Actions - Edit Message
export async function editMessage(req: Request, res: Response) {
  const { id = "" } = req.params as { id?: string };
  const { text } = req.body;
  const userId = req.user!.sub;

  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid message ID" });
  }

  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return res.status(400).json({ error: "Message text is required" });
  }

  try {
    const message = await MessageModel.findById(id);
    if (!message) {
      return res.status(404).json({ error: "Message not found" });
    }

    if (message.senderId.toString() !== userId) {
      return res.status(403).json({ error: "You can only edit your own messages" });
    }

    message.text = text.trim();
    message.isEdited = true;
    await message.save();

    const io = getGlobalIO();
    if (io) {
      io.to(`conv:${message.conversationId}`).emit("message:edited", message);
    }

    res.json(message);
  } catch (error) {
    console.error("Edit message error:", error);
    res.status(500).json({ error: "Failed to edit message" });
  }
}

// Message Actions - Delete Message (soft delete)
export async function deleteMessage(req: Request, res: Response) {
  const { id = "" } = req.params as { id?: string };
  const userId = req.user!.sub;

  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid message ID" });
  }

  try {
    const message = await MessageModel.findById(id);
    if (!message) {
      return res.status(404).json({ error: "Message not found" });
    }

    if (message.senderId.toString() !== userId) {
      return res.status(403).json({ error: "You can only delete your own messages" });
    }

    message.deletedAt = new Date();
    // Use set with casting to avoid TS exactOptionalPropertyTypes complaints
    message.set("text", null as any);
    message.set("file", null as any);
    await message.save();

    const io = getGlobalIO();
    if (io) {
      io.to(`conv:${message.conversationId}`).emit("message:deleted", { 
        messageId: id,
        conversationId: message.conversationId 
      });
    }

    res.json({ message: "Message deleted successfully", deletedMessage: message });
  } catch (error) {
    console.error("Delete message error:", error);
    res.status(500).json({ error: "Failed to delete message" });
  }
}

// Message Actions - Add Reaction
export async function addReaction(req: Request, res: Response) {
  const { id = "" } = req.params as { id?: string };
  const { emoji } = req.body;
  const userId = req.user!.sub;

  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid message ID" });
  }

  if (!emoji || typeof emoji !== "string") {
    return res.status(400).json({ error: "Emoji is required" });
  }

  try {
    const message = await MessageModel.findById(id);
    if (!message) {
      return res.status(404).json({ error: "Message not found" });
    }

    // Check if user already reacted with this emoji
    const existingReaction = message.reactions.find(
      r => r.userId && r.userId.toString() === userId && r.emoji === emoji
    );

    if (existingReaction) {
      return res.status(400).json({ error: "You already reacted with this emoji" });
    }

    message.reactions.push({
      userId: userId as any,
      emoji,
      createdAt: new Date()
    });
    await message.save();

    const io = getGlobalIO();
    if (io) {
      io.to(`conv:${message.conversationId}`).emit("message:reaction", {
        messageId: id,
        reaction: { userId, emoji, createdAt: new Date() },
        action: "add"
      });
    }

    res.json(message);
  } catch (error) {
    console.error("Add reaction error:", error);
    res.status(500).json({ error: "Failed to add reaction" });
  }
}

// Message Actions - Remove Reaction
export async function removeReaction(req: Request, res: Response) {
  const { id = "", emoji } = req.params as { id?: string; emoji?: string };
  const userId = req.user!.sub;

  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid message ID" });
  }

  try {
    const message = await MessageModel.findById(id);
    if (!message) {
      return res.status(404).json({ error: "Message not found" });
    }

    const filtered = message.reactions.filter(
      r => !(r.userId && r.userId.toString() === userId && r.emoji === emoji)
    );
    // Use set to avoid DocumentArray assignment typing issues
    message.set("reactions", filtered as any);
    await message.save();

    const io = getGlobalIO();
    if (io) {
      io.to(`conv:${message.conversationId}`).emit("message:reaction", {
        messageId: id,
        reaction: { userId, emoji },
        action: "remove"
      });
    }

    res.json(message);
  } catch (error) {
    console.error("Remove reaction error:", error);
    res.status(500).json({ error: "Failed to remove reaction" });
  }
}

// Message Actions - Pin Message
export async function pinMessage(req: Request, res: Response) {
  const { id = "" } = req.params as { id?: string };
  const userId = req.user!.sub;

  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid message ID" });
  }

  try {
    const message = await MessageModel.findById(id);
    if (!message) {
      return res.status(404).json({ error: "Message not found" });
    }

    const conversation = await ConversationModel.findById(message.conversationId);
    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    // Check if user is admin (for group chats) or member (for 1-1)
    const isAdmin = conversation.isGroup && conversation.admins?.includes(userId as any);
    const isMember = conversation.members.includes(userId as any);

    if (!isMember || (conversation.isGroup && !isAdmin)) {
      return res.status(403).json({ error: "You don't have permission to pin messages" });
    }

    message.isPinned = true;
    await message.save();

    if (!conversation.pinnedMessages) {
      conversation.pinnedMessages = [];
    }
    if (!conversation.pinnedMessages.includes(message._id as any)) {
      conversation.pinnedMessages.push(message._id);
    }
    await conversation.save();

    const io = getGlobalIO();
    if (io) {
      io.to(`conv:${message.conversationId}`).emit("message:pinned", {
        messageId: id,
        action: "pin"
      });
    }

    res.json(message);
  } catch (error) {
    console.error("Pin message error:", error);
    res.status(500).json({ error: "Failed to pin message" });
  }
}

// Message Actions - Unpin Message
export async function unpinMessage(req: Request, res: Response) {
  const { id = "" } = req.params as { id?: string };
  const userId = req.user!.sub;

  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid message ID" });
  }

  try {
    const message = await MessageModel.findById(id);
    if (!message) {
      return res.status(404).json({ error: "Message not found" });
    }

    const conversation = await ConversationModel.findById(message.conversationId);
    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    // Check if user is admin (for group chats) or member (for 1-1)
    const isAdmin = conversation.isGroup && conversation.admins?.includes(userId as any);
    const isMember = conversation.members.includes(userId as any);

    if (!isMember || (conversation.isGroup && !isAdmin)) {
      return res.status(403).json({ error: "You don't have permission to unpin messages" });
    }

    message.isPinned = false;
    await message.save();

    if (conversation.pinnedMessages) {
      conversation.pinnedMessages = conversation.pinnedMessages.filter(
        (msgId: any) => msgId.toString() !== id
      );
      await conversation.save();
    }

    const io = getGlobalIO();
    if (io) {
      io.to(`conv:${message.conversationId}`).emit("message:pinned", {
        messageId: id,
        action: "unpin"
      });
    }

    res.json(message);
  } catch (error) {
    console.error("Unpin message error:", error);
    res.status(500).json({ error: "Failed to unpin message" });
  }
}

// Message Actions - Star Message
export async function starMessage(req: Request, res: Response) {
  const { id = "" } = req.params as { id?: string };
  const userId = req.user!.sub;

  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid message ID" });
  }

  try {
    const message = await MessageModel.findById(id);
    if (!message) {
      return res.status(404).json({ error: "Message not found" });
    }

    message.isStarred = true;
    await message.save();

    res.json(message);
  } catch (error) {
    console.error("Star message error:", error);
    res.status(500).json({ error: "Failed to star message" });
  }
}

// Message Actions - Search Messages
export async function searchMessages(req: Request, res: Response) {
  const { query, conversationId } = req.query;
  const userId = req.user!.sub;

  if (!query || typeof query !== "string") {
    return res.status(400).json({ error: "Search query is required" });
  }

  try {
    const searchQuery: any = {
      text: { $regex: query, $options: "i" },
      deletedAt: null
    };

    if (conversationId && mongoose.Types.ObjectId.isValid(conversationId as string)) {
      // Verify user is member of conversation
      const conversation = await ConversationModel.findById(conversationId);
      if (!conversation || !conversation.members.includes(userId as any)) {
        return res.status(403).json({ error: "You don't have access to this conversation" });
      }
      searchQuery.conversationId = conversationId;
    }

    const messages = await MessageModel.find(searchQuery)
      .sort({ createdAt: -1 })
      .limit(50)
      .populate("senderId", "name avatar")
      .populate("replyTo", "text senderId");

    res.json(messages);
  } catch (error) {
    console.error("Search messages error:", error);
    res.status(500).json({ error: "Failed to search messages" });
  }
}

// Message Actions - Mark as Read
export async function markAsRead(req: Request, res: Response) {
  const { id = "" } = req.params as { id?: string };
  const { messageId } = req.body;
  const userId = req.user!.sub;

  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid conversation ID" });
  }

  try {
    const conversation = await ConversationModel.findById(id);
    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    if (!conversation.members.includes(userId as any)) {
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
    if (messageId && mongoose.Types.ObjectId.isValid(messageId)) {
      const message = await MessageModel.findById(messageId);
      if (message && message.conversationId.toString() === id) {
        // Check if already read by this user
        const alreadyRead = message.readBy.some(
          (r: any) => r.userId.toString() === userId
        );

        if (!alreadyRead) {
          message.readBy.push({
            userId: userId as any,
            readAt: new Date()
          });
          await message.save();

          const io = getGlobalIO();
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
  } catch (error) {
    console.error("Mark as read error:", error);
    res.status(500).json({ error: "Failed to mark as read" });
  }
}

// Group Management - Add Members
export async function addMembers(req: Request, res: Response) {
  const { id = "" } = req.params as { id?: string };
  const { userIds } = req.body;
  const currentUserId = req.user!.sub;

  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid conversation ID" });
  }

  if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
    return res.status(400).json({ error: "User IDs array is required" });
  }

  try {
    const conversation = await ConversationModel.findById(id);
    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    if (!conversation.isGroup) {
      return res.status(400).json({ error: "This is not a group conversation" });
    }

    // Check if user is admin
    const isAdmin = conversation.admins?.includes(currentUserId as any);
    if (!isAdmin) {
      return res.status(403).json({ error: "Only admins can add members" });
    }

    // Add new members (avoid duplicates)
    const newMembers = userIds.filter(
      (uid: string) => !conversation.members.includes(uid as any)
    );
    conversation.members.push(...(newMembers as any));

    await conversation.save();

    const io = getGlobalIO();
    if (io) {
      io.to(`conv:${id}`).emit("group:member-added", {
        conversationId: id,
        userIds: newMembers,
        addedBy: currentUserId
      });
    }

    res.json(conversation);
  } catch (error) {
    console.error("Add members error:", error);
    res.status(500).json({ error: "Failed to add members" });
  }
}

// Group Management - Remove Member
export async function removeMember(req: Request, res: Response) {
  const { id = "", userId = "" } = req.params as { id?: string; userId?: string };
  const currentUserId = req.user!.sub;

  if (!id || !mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ error: "Invalid ID" });
  }

  try {
    const conversation = await ConversationModel.findById(id);
    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    if (!conversation.isGroup) {
      return res.status(400).json({ error: "This is not a group conversation" });
    }

    // Check if user is admin or removing themselves
    const isAdmin = conversation.admins?.includes(currentUserId as any);
    const isRemovingSelf = userId === currentUserId;

    if (!isAdmin && !isRemovingSelf) {
      return res.status(403).json({ error: "You don't have permission to remove this member" });
    }

    conversation.members = conversation.members.filter(
      (m: any) => m.toString() !== userId
    );

    // Remove from admins if they were an admin
    if (conversation.admins) {
      conversation.admins = conversation.admins.filter(
        (a: any) => a.toString() !== userId
      );
    }

    await conversation.save();

    const io = getGlobalIO();
    if (io) {
      io.to(`conv:${id}`).emit("group:member-removed", {
        conversationId: id,
        userId,
        removedBy: currentUserId
      });
    }

    res.json(conversation);
  } catch (error) {
    console.error("Remove member error:", error);
    res.status(500).json({ error: "Failed to remove member" });
  }
}

// Group Management - Update Group Info
export async function updateGroupInfo(req: Request, res: Response) {
  const { id = "" } = req.params as { id?: string };
  const { title, avatar } = req.body;
  const currentUserId = req.user!.sub;

  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid conversation ID" });
  }

  try {
    const conversation = await ConversationModel.findById(id);
    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    if (!conversation.isGroup) {
      return res.status(400).json({ error: "This is not a group conversation" });
    }

    // Check if user is admin
    const isAdmin = conversation.admins?.includes(currentUserId as any);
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

    const io = getGlobalIO();
    if (io) {
      io.to(`conv:${id}`).emit("group:info-updated", {
        conversationId: id,
        title: conversation.title,
        avatar: conversation.groupAvatar,
        updatedBy: currentUserId
      });
    }

    res.json(conversation);
  } catch (error) {
    console.error("Update group info error:", error);
    res.status(500).json({ error: "Failed to update group info" });
  }
}

// Group Management - Make Admin
export async function makeAdmin(req: Request, res: Response) {
  const { id = "", userId = "" } = req.params as { id?: string; userId?: string };
  const currentUserId = req.user!.sub;

  if (!id || !mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ error: "Invalid ID" });
  }

  try {
    const conversation = await ConversationModel.findById(id);
    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    if (!conversation.isGroup) {
      return res.status(400).json({ error: "This is not a group conversation" });
    }

    // Check if current user is admin (or creator - first admin)
    const isAdmin = conversation.admins?.includes(currentUserId as any);
    if (!isAdmin) {
      return res.status(403).json({ error: "Only admins can make other members admins" });
    }

    // Check if target user is a member
    if (!conversation.members.includes(userId as any)) {
      return res.status(400).json({ error: "User is not a member of this group" });
    }

    // Add to admins if not already
    if (!conversation.admins) {
      conversation.admins = [];
    }
    if (!conversation.admins.includes(userId as any)) {
      conversation.admins.push(userId as any);
      await conversation.save();

      const io = getGlobalIO();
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
  } catch (error) {
    console.error("Make admin error:", error);
    res.status(500).json({ error: "Failed to make admin" });
  }
}

// Group Management - Remove Admin
export async function removeAdmin(req: Request, res: Response) {
  const { id = "", userId = "" } = req.params as { id?: string; userId?: string };
  const currentUserId = req.user!.sub;

  if (!id || !mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ error: "Invalid ID" });
  }

  try {
    const conversation = await ConversationModel.findById(id);
    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    if (!conversation.isGroup) {
      return res.status(400).json({ error: "This is not a group conversation" });
    }

    // Check if current user is admin
    const isAdmin = conversation.admins?.includes(currentUserId as any);
    if (!isAdmin) {
      return res.status(403).json({ error: "Only admins can remove other admins" });
    }

    // Can't remove yourself
    if (userId === currentUserId) {
      return res.status(400).json({ error: "You cannot remove yourself as admin" });
    }

    // Remove from admins
    if (conversation.admins) {
      conversation.admins = conversation.admins.filter(
        (a: any) => a.toString() !== userId
      );
      await conversation.save();

      const io = getGlobalIO();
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
  } catch (error) {
    console.error("Remove admin error:", error);
    res.status(500).json({ error: "Failed to remove admin" });
  }
}

// Group Management - Leave Group
export async function leaveGroup(req: Request, res: Response) {
  const { id = "" } = req.params as { id?: string };
  const currentUserId = req.user!.sub;

  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid conversation ID" });
  }

  try {
    const conversation = await ConversationModel.findById(id);
    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    if (!conversation.isGroup) {
      return res.status(400).json({ error: "This is not a group conversation" });
    }

    // Remove user from members
    conversation.members = conversation.members.filter(
      (m: any) => m.toString() !== currentUserId
    );

    // Remove from admins if they were an admin
    if (conversation.admins) {
      conversation.admins = conversation.admins.filter(
        (a: any) => a.toString() !== currentUserId
      );
    }

    await conversation.save();

    const io = getGlobalIO();
    if (io) {
      io.to(`conv:${id}`).emit("group:member-removed", {
        conversationId: id,
        userId: currentUserId,
        removedBy: currentUserId
      });
    }

    res.json({ success: true, message: "Left group successfully" });
  } catch (error) {
    console.error("Leave group error:", error);
    res.status(500).json({ error: "Failed to leave group" });
  }
}

// Group Management - Get Unread Count
export async function getUnreadCount(req: Request, res: Response) {
  const { id = "" } = req.params as { id?: string };
  const userId = req.user!.sub;

  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid conversation ID" });
  }

  try {
    const conversation = await ConversationModel.findById(id);
    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    if (!conversation.members.includes(userId as any)) {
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
  } catch (error) {
    console.error("Get unread count error:", error);
    res.status(500).json({ error: "Failed to get unread count" });
  }
}