"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessageModel = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const MessageSchema = new mongoose_1.default.Schema({
    conversationId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "Conversation", required: true },
    senderId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["text", "file", "image"], default: "text" },
    text: String,
    file: { url: String, name: String, size: Number, mime: String },
    // Updated readBy to include timestamps
    readBy: [{
            userId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "User" },
            readAt: { type: Date, default: Date.now }
        }],
    // New fields
    replyTo: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "Message" },
    reactions: [{
            userId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "User" },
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
    revokedBy: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "User", default: null }
}, { timestamps: true });
// Indexes for performance
MessageSchema.index({ conversationId: 1, createdAt: -1 });
MessageSchema.index({ conversationId: 1, isPinned: 1 });
MessageSchema.index({ senderId: 1, createdAt: -1 });
MessageSchema.index({ text: "text" }); // Text search index
exports.MessageModel = mongoose_1.default.model("Message", MessageSchema);
//# sourceMappingURL=message.model.js.map