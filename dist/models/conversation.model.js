"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConversationModel = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const ConversationSchema = new mongoose_1.default.Schema({
    members: [{ type: mongoose_1.default.Schema.Types.ObjectId, ref: "User", required: true }],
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
            userId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "User" },
            startedAt: { type: Date, default: Date.now }
        }],
    admins: [{ type: mongoose_1.default.Schema.Types.ObjectId, ref: "User" }],
    groupAvatar: { type: String },
    groupSettings: {
        onlyAdminsCanPost: { type: Boolean, default: false },
        allowMemberInvites: { type: Boolean, default: true }
    },
    pinnedMessages: [{ type: mongoose_1.default.Schema.Types.ObjectId, ref: "Message" }]
}, { timestamps: true });
ConversationSchema.index({ lastMessageAt: -1 });
ConversationSchema.index({ members: 1 });
ConversationSchema.index({ isGroup: 1, lastMessageAt: -1 });
exports.ConversationModel = mongoose_1.default.model("Conversation", ConversationSchema);
//# sourceMappingURL=conversation.model.js.map