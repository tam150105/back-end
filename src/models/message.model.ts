import mongoose from "mongoose";

const MessageSchema = new mongoose.Schema({
  conversationId: { type: mongoose.Schema.Types.ObjectId, ref: "Conversation", required: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  type: { type: String, enum: ["text","file","image"], default: "text" },
  text: String,
  file: { url: String, name: String, size: Number, mime: String },
  // Updated readBy to include timestamps
  readBy: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    readAt: { type: Date, default: Date.now }
  }],
  // New fields
  replyTo: { type: mongoose.Schema.Types.ObjectId, ref: "Message" },
  reactions: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    emoji: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
  }],
  isPinned: { type: Boolean, default: false },
  isStarred: { type: Boolean, default: false },
  isEdited: { type: Boolean, default: false },
  deletedAt: { type: Date, default: null },
  // Revoke for everyone
  isRevoked: { type: Boolean, default: false },
  revokedAt: { type: Date, default: null },
  revokedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
}, { timestamps: true });

// Indexes for performance
MessageSchema.index({ conversationId: 1, createdAt: -1 });
MessageSchema.index({ conversationId: 1, isPinned: 1 });
MessageSchema.index({ senderId: 1, createdAt: -1 });
MessageSchema.index({ text: "text" }); // Text search index

export const MessageModel = mongoose.model("Message", MessageSchema);