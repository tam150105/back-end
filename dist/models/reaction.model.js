"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReactionModel = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const ReactionSchema = new mongoose_1.default.Schema({
    messageId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "Message", required: true },
    userId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "User", required: true },
    emoji: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
}, { timestamps: true });
// Index for quick lookups
ReactionSchema.index({ messageId: 1, userId: 1, emoji: 1 }, { unique: true });
ReactionSchema.index({ messageId: 1, createdAt: -1 });
exports.ReactionModel = mongoose_1.default.model("Reaction", ReactionSchema);
//# sourceMappingURL=reaction.model.js.map