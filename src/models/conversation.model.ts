import mongoose from "mongoose";

const ConversationSchema = new mongoose.Schema({
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }],
    isGroup: { type: Boolean, default: false },
    title: { type: String },
    lastMessageAt: { type: Date, default: Date.now },
    // New fields for group management and features
    unreadCount: { 
      type: Map, 
      of: Number,
      default: new Map()
    },
    typingUsers: [{ 
      userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      startedAt: { type: Date, default: Date.now }
    }],
    admins: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    groupAvatar: { type: String },
    groupSettings: {
      onlyAdminsCanPost: { type: Boolean, default: false },
      allowMemberInvites: { type: Boolean, default: true }
    },
    pinnedMessages: [{ type: mongoose.Schema.Types.ObjectId, ref: "Message" }]
  }, { timestamps: true });

  ConversationSchema.index({ lastMessageAt: -1 });
  ConversationSchema.index({ members: 1 });
  ConversationSchema.index({ isGroup: 1, lastMessageAt: -1 });
  
  export const ConversationModel = mongoose.model("Conversation", ConversationSchema);