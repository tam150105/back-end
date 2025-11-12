import mongoose, { Schema, Document, Model } from "mongoose";

export interface IOtp extends Document {
  email: string;
  otpHash: string;
  expiresAt: Date;
  isUsed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const otpSchema = new Schema<IOtp>(
    {
      email: { type: String, required: true, index: true, lowercase: true, trim: true },
      otpHash: { type: String, required: true },
      expiresAt: { type: Date, required: true, index: true },
      isUsed: { type: Boolean, default: false, index: true },
    },
    { timestamps: true }
  );
  
  // Dọn dữ liệu hết hạn
  otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  
  export const OtpModel: Model<IOtp> =
    mongoose.models.Otp || mongoose.model<IOtp>("Otp", otpSchema)