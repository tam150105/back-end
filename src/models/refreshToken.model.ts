import mongoose , { Schema, Document, Model } from "mongoose";
export interface IRefreshToken extends Document {
  user: mongoose.Types.ObjectId;
  token: string;           // refresh token (hash để lưu DB)
  expiresAt: Date;
  createdAt: Date;
  revokedAt?: Date;
}
const refreshTokenSchema = new Schema<IRefreshToken>({
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    token: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    createdAt: { type: Date, default: Date.now },
    revokedAt: { type: Date }
});


export const RefreshTokenModel: Model<IRefreshToken> =
  mongoose.models.RefreshToken ||
  mongoose.model<IRefreshToken>("RefreshToken", refreshTokenSchema);