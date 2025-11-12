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
exports.UserModel = void 0;
const mongoose_1 = __importStar(require("mongoose"));
const userSchema = new mongoose_1.Schema({
    name: { type: String, required: true, trim: true, minlength: 2 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true }, // 👈 thêm field này
    role: { type: String, enum: ["user", "admin", "manager"], default: "user" },
    avatar: { type: String, default: "" }, // 👈 thêm dòng này
    username: {
        type: String,
        trim: true,
        lowercase: true,
        minlength: 3,
        maxlength: 50,
        match: /^[a-z0-9.]+$/,
    }, // 👈 username tùy chọn, chỉ cho chữ thường, số và dấu chấm
    isEmailVerified: { type: Boolean, default: false }, // 👈 thêm trạng thái xác thực email
    time: { type: Date, default: Date.now },
    // New fields for online status
    onlineStatus: { type: String, enum: ["online", "offline", "away"], default: "offline" },
    lastSeen: { type: Date, default: Date.now },
    statusMessage: { type: String, default: "" }
}, { timestamps: true });
// Indexes
userSchema.index({ name: 1, createdAt: -1 });
userSchema.index({ name: "text", email: "text", username: "text" }); // Text search index
// Đảm bảo username là duy nhất nếu được đặt (sparse để cho phép null/undefined)
userSchema.index({ username: 1 }, { unique: true, sparse: true });
userSchema.index({ onlineStatus: 1, lastSeen: -1 }); // For online status queries
// Export
exports.UserModel = mongoose_1.default.models.User || mongoose_1.default.model("User", userSchema);
//# sourceMappingURL=user.model.js.map