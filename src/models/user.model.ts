import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;   // 👈 thêm dòng này
  time: Date;    
  role: "user" | "admin" | "manager";
  createdAt: Date;
  updatedAt: Date;
  avatar?: string;
  username?: string; // 👈 thêm username (handle) của Facebook/người dùng
  isEmailVerified: boolean; // 👈 thêm trạng thái xác thực email
  // New fields for online status
  onlineStatus?: "online" | "offline" | "away";
  lastSeen?: Date;
  statusMessage?: string;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, minlength: 2 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true }, // 👈 thêm field này
    role: { type: String, enum: ["user", "admin", "manager"], default: "user" },
    avatar: { type: String, default: "" },   // 👈 thêm dòng này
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
  },
  { timestamps: true }
);

// Indexes
userSchema.index({ name: 1, createdAt: -1 });
userSchema.index({ name: "text", email: "text", username: "text" }); // Text search index
// Đảm bảo username là duy nhất nếu được đặt (sparse để cho phép null/undefined)
userSchema.index({ username: 1 }, { unique: true, sparse: true });
userSchema.index({ onlineStatus: 1, lastSeen: -1 }); // For online status queries

// Export
export const UserModel: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", userSchema);
